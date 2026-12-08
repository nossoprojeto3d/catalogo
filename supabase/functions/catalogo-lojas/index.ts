// Lojas do catálogo (só o administrador). Ações (campo `acao`):
// - criar (padrão): gera o repositório de dados a partir de nossoprojeto3d/catalogo-modelo, liga o
//   GitHub Pages, grava nome e WhatsApp e cadastra o Gmail do dono. Site no ar em 1 a 2 minutos.
// - bloquear / desbloquear: marca `bloqueio` no catalogo.json da loja (o site mostra o aviso e
//   não deixa ver o catálogo) e em catalogo_lojas (o dono perde o painel).
// - apagar: apaga o repositório (o site sai do ar), a loja e o cadastro do dono. Pede `confirmacao` = slug.
// - dominio: liga (ou tira, com `dominio` vazio) o domínio próprio da loja: avisa o GitHub Pages e grava
//   `dominio` no catalogo.json, que faz a rotina montar o site na raiz do domínio.
// - conferir-dominio: lê no GitHub o estado do cadeado (certificado) do domínio; quando o cadeado
//   sai, liga o "HTTPS obrigatório"; se o GitHub desistiu do cadeado, pede de novo.
// A loja da Nosso Projeto (`catalogo`) nunca é bloqueada nem apagada por aqui.
// Usa o segredo GITHUB_TOKEN (precisa de Administration, Contents e Pages em todos os repositórios).
import { createClient } from 'npm:@supabase/supabase-js@2';

const DONO = 'nossoprojeto3d';
const MODELO = `${DONO}/catalogo-modelo`;
const ORIGENS = ['https://nossoprojeto3d.com.br', 'https://www.nossoprojeto3d.com.br', 'http://localhost:5173'];

function cabecalhos(origem: string | null) {
  return {
    // Lojas com domínio próprio também chamam: aceita qualquer site https (quem decide o acesso é o login).
    'Access-Control-Allow-Origin': origem && (ORIGENS.includes(origem) || origem.startsWith('https://')) ? origem : ORIGENS[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

const paraBase64 = (texto: string) => {
  let s = '';
  for (const byte of new TextEncoder().encode(texto)) s += String.fromCharCode(byte);
  return btoa(s);
};
const deBase64 = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

Deno.serve(async (req) => {
  const cors = cabecalhos(req.headers.get('Origin'));
  const responder = (dados: unknown, status = 200) =>
    new Response(JSON.stringify(dados), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  const falhar = (mensagem: string, status = 400) => responder({ erro: mensagem }, status);

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return falhar('Método não aceito.', 405);

  // Só o administrador aprovado.
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: usuario } = await admin.auth.getUser(jwt);
  if (!usuario?.user) return falhar('Sessão encerrada. Entre de novo.', 401);
  const { data: eu } = await admin.from('catalogo_membros').select('situacao, admin').eq('user_id', usuario.user.id).maybeSingle();
  if (eu?.situacao !== 'aprovado' || !eu.admin) return falhar('Só o administrador mexe nas lojas.', 403);

  // Dados da loja.
  let pedido: { acao?: string; confirmacao?: string; dominio?: string; nome?: string; slug?: string; email?: string; whatsapp?: string; instagram?: string };
  try { pedido = await req.json(); } catch { return falhar('Pedido inválido.'); }
  const acao = pedido.acao ?? 'criar';
  if (acao !== 'criar') return await mudarLoja(acao, pedido, admin, falhar, responder);
  const nome = (pedido.nome ?? '').trim().slice(0, 40);
  const slug = (pedido.slug ?? '').trim().toLowerCase();
  const email = (pedido.email ?? '').trim().toLowerCase();
  const whatsapp = (pedido.whatsapp ?? '').replace(/\D/g, '');
  const instagram = (pedido.instagram ?? '').replace(/^@/, '').trim();
  if (!nome) return falhar('Escreva o nome da loja.');
  if (!/^[a-z0-9][a-z0-9-]{1,29}$/.test(slug)) return falhar('O endereço usa só letras minúsculas, números e hífen (2 a 30).');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return falhar('Confira o Gmail do dono.');
  if (whatsapp.length < 12 || whatsapp.length > 13) return falhar('WhatsApp com DDI e DDD, como 5562999998888.');

  const { data: repetida } = await admin.from('catalogo_lojas').select('slug').or(`slug.eq.${slug},dono_email.ilike.${email}`).limit(1);
  if (repetida?.length) return falhar(repetida[0].slug === slug ? 'Já existe uma loja com esse endereço.' : 'Esse Gmail já é dono de outra loja.');

  const token = Deno.env.get('GITHUB_TOKEN');
  if (!token) return falhar('A chave do GitHub não está configurada.', 503);
  const github = chamarGithub(token);
  const repo = `${DONO}/${slug}`;

  // 1. Repositório a partir do modelo.
  const gerado = await github(`/repos/${MODELO}/generate`, 'POST', { owner: DONO, name: slug, description: `Loja ${nome} do catálogo`, private: false });
  if (gerado.status === 422) return falhar('Esse endereço já está em uso no GitHub. Escolha outro.');
  if (gerado.status === 401 || gerado.status === 403) return falhar('A chave do GitHub não pode criar repositórios. Gere uma com acesso a todos os repositórios.', 502);
  if (!gerado.ok) return falhar(`O GitHub recusou a criação (${gerado.status}).`, 502);

  // 2. Espera a cópia dos arquivos e grava nome, WhatsApp e Instagram.
  let arquivo: { sha: string; content: string } | null = null;
  for (let i = 0; i < 15 && !arquivo; i++) {
    const r = await github(`/repos/${repo}/contents/public/catalogo.json`);
    if (r.ok) arquivo = await r.json();
    else await esperar(1000);
  }
  if (!arquivo) return falhar('O repositório foi criado, mas os arquivos não chegaram a tempo. Tente de novo em instantes.', 502);

  // 3. Liga o site (GitHub Pages pela rotina publicar.yml).
  const pages = await github(`/repos/${repo}/pages`, 'POST', { build_type: 'workflow' });
  if (!pages.ok && pages.status !== 409) return falhar(`Não consegui ligar o site (${pages.status}).`, 502);

  const dados = JSON.parse(deBase64(arquivo.content));
  dados.marca = { ...dados.marca, nome };
  dados.loja = { ...dados.loja, whatsapp, instagram };
  const gravado = await github(`/repos/${repo}/contents/public/catalogo.json`, 'PUT', {
    message: `Começar a loja ${nome}`,
    content: paraBase64(`${JSON.stringify(dados, null, 2)}\n`),
    sha: arquivo.sha,
  });
  if (!gravado.ok) return falhar(`Não consegui gravar os dados iniciais (${gravado.status}).`, 502);

  // 4. Cadastra a loja e o dono. Quando ele entrar com o Gmail, já cai nela.
  const { data: conta } = await admin.from('catalogo_membros').select('user_id').ilike('email', email).maybeSingle();
  const { error } = await admin.from('catalogo_lojas').insert({ slug, nome, repo, dono_email: email, dono_id: conta?.user_id ?? null });
  if (error) return falhar('O site foi criado, mas não consegui cadastrar a loja no banco.', 500);
  if (conta) await admin.from('catalogo_membros').update({ situacao: 'aprovado', decidido_em: new Date().toISOString() }).eq('user_id', conta.user_id).eq('situacao', 'pendente');

  return responder({ slug, site: `https://nossoprojeto3d.com.br/${slug}/`, painel: `https://nossoprojeto3d.com.br/${slug}/painel/` });
});

type Falhar = (mensagem: string, status?: number) => Response;
type Responder = (dados: unknown, status?: number) => Response;

const LOJA_DA_CASA = 'catalogo';

function chamarGithub(token: string) {
  return (caminho: string, metodo = 'GET', corpo?: unknown) =>
    fetch(`https://api.github.com${caminho}`, {
      method: metodo,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'painel-catalogo',
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
}

// Bloquear, desbloquear ou apagar uma loja que já existe.
// deno-lint-ignore no-explicit-any
async function mudarLoja(acao: string, pedido: { slug?: string; confirmacao?: string; dominio?: string }, admin: any, falhar: Falhar, responder: Responder) {
  if (!['bloquear', 'desbloquear', 'apagar', 'dominio', 'conferir-dominio'].includes(acao)) return falhar('Ação desconhecida.');
  const slug = (pedido.slug ?? '').trim().toLowerCase();
  if (slug === LOJA_DA_CASA) return falhar('A loja da Nosso Projeto 3D não pode ser mudada por aqui.');
  const { data: loja } = await admin.from('catalogo_lojas').select('slug, nome, repo, dono_id, bloqueada, dominio').eq('slug', slug).maybeSingle();
  if (!loja) return falhar('Loja não encontrada.', 404);

  const token = Deno.env.get('GITHUB_TOKEN');
  if (!token) return falhar('A chave do GitHub não está configurada.', 503);
  const github = chamarGithub(token);

  if (acao === 'apagar') {
    if ((pedido.confirmacao ?? '').trim().toLowerCase() !== slug) return falhar('Para apagar, escreva o endereço da loja exatamente.');
    const apagado = await github(`/repos/${loja.repo}`, 'DELETE');
    if (!apagado.ok && apagado.status !== 404) return falhar(`O GitHub não deixou apagar o repositório (${apagado.status}).`, 502);
    await admin.from('catalogo_lojas').delete().eq('slug', slug);
    // O cadastro do dono sai junto (nunca o de um administrador).
    if (loja.dono_id) await admin.from('catalogo_membros').delete().eq('user_id', loja.dono_id).eq('admin', false);
    return responder({ slug, apagada: true });
  }

  // Lê o catalogo.json da loja, deixa `mudar` alterar e grava de novo (a gravação republica o site).
  const regravar = async (mudar: (dados: Record<string, unknown>) => void, mensagem: string) => {
    const r = await github(`/repos/${loja.repo}/contents/public/catalogo.json`);
    if (!r.ok) return `Não consegui ler o catálogo da loja (${r.status}).`;
    const arquivo = await r.json();
    const dados = JSON.parse(deBase64(arquivo.content));
    mudar(dados);
    const gravado = await github(`/repos/${loja.repo}/contents/public/catalogo.json`, 'PUT', {
      message: mensagem,
      content: paraBase64(`${JSON.stringify(dados, null, 2)}\n`),
      sha: arquivo.sha,
    });
    return gravado.ok ? null : `Não consegui gravar no catálogo da loja (${gravado.status}).`;
  };

  if (acao === 'conferir-dominio') {
    if (!loja.dominio) return falhar('Esta loja não tem domínio próprio.');
    const lido = await github(`/repos/${loja.repo}/pages`);
    if (!lido.ok) return falhar(`Não consegui ler o site no GitHub (${lido.status}).`, 502);
    const pages = await lido.json();
    let certificado: string | null = pages.https_certificate?.state ?? null;
    let httpsObrigatorio = !!pages.https_enforced;
    if (certificado === 'approved' && !httpsObrigatorio) {
      httpsObrigatorio = (await github(`/repos/${loja.repo}/pages`, 'PUT', { cname: loja.dominio, https_enforced: true })).ok;
    } else if (!certificado || ['errored', 'bad_authz', 'authorization_revoked'].includes(certificado)) {
      // Gravar o domínio de novo faz o GitHub tentar o cadeado outra vez (ex.: o DNS ficou certo depois).
      if ((await github(`/repos/${loja.repo}/pages`, 'PUT', { cname: loja.dominio })).ok) certificado = 'new';
    }
    return responder({ dominio: loja.dominio, certificado, httpsObrigatorio });
  }

  if (acao === 'dominio') {
    const dominio = (pedido.dominio ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
    if (dominio && !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(dominio)) return falhar('Confira o domínio, como lojadolucca.com.br.');
    if (dominio.endsWith('nossoprojeto3d.com.br') || dominio.endsWith('github.io')) return falhar('Esse domínio não pode ser usado por uma loja.');
    if (dominio) {
      const { data: outra } = await admin.from('catalogo_lojas').select('slug').ilike('dominio', dominio).neq('slug', slug).limit(1);
      if (outra?.length) return falhar('Esse domínio já é de outra loja.');
    }
    const pages = await github(`/repos/${loja.repo}/pages`, 'PUT', { cname: dominio || null });
    if (!pages.ok) return falhar(`O GitHub não aceitou o domínio (${pages.status}).`, 502);
    const erro = await regravar((d) => { if (dominio) d.dominio = dominio; else delete d.dominio; }, dominio ? `Usar o domínio ${dominio}` : 'Voltar para o endereço da Nosso Projeto');
    if (erro) return falhar(erro, 502);
    await admin.from('catalogo_lojas').update({ dominio: dominio || null }).eq('slug', slug);
    return responder({ slug, dominio: dominio || null, site: dominio ? `https://${dominio}/` : `https://nossoprojeto3d.com.br/${slug}/` });
  }

  // Bloquear ou desbloquear: o site lê `bloqueio` do catalogo.json; o painel lê catalogo_lojas.
  const bloquear = acao === 'bloquear';
  const erro = await regravar((d) => { if (bloquear) d.bloqueio = { ativo: true }; else delete d.bloqueio; }, bloquear ? 'Bloquear a loja' : 'Desbloquear a loja');
  if (erro) return falhar(erro, 502);
  await admin.from('catalogo_lojas').update({ bloqueada: bloquear, bloqueada_em: bloquear ? new Date().toISOString() : null }).eq('slug', slug);
  return responder({ slug, bloqueada: bloquear });
}
