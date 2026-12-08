// Intermediário entre o painel e o GitHub. A chave do GitHub fica só aqui, como segredo
// (GITHUB_TOKEN). Quem chama precisa estar logado com o Google, aprovado em
// catalogo_membros e ser o dono da loja (ou o administrador). Só repassa as chamadas
// que o painel usa, no repositório de dados da loja (catalogo_lojas.repo).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { arvorePermitida, blobPermitido } from './regras.ts';

const CONTA = 'nossoprojeto3d/';
const ORIGENS = ['https://nossoprojeto3d.com.br', 'https://www.nossoprojeto3d.com.br', 'http://localhost:5173'];

const RAMO = '(main|teste)';
const SHA = '[0-9a-f]{40}';
// [método, caminho] que o painel usa (ver src/painel/github.ts).
const PERMITIDOS: [string, RegExp][] = [
  ['GET', new RegExp(`^/git/ref/heads/${RAMO}$`)],
  ['GET', new RegExp(`^/contents/public/(catalogo\\.json|imagens)\\?ref=${SHA}$`)],
  ['GET', new RegExp(`^/git/commits/${SHA}$`)],
  ['POST', /^\/git\/(blobs|trees|commits)$/],
  ['PATCH', new RegExp(`^/git/refs/heads/${RAMO}$`)],
];

function cabecalhos(origem: string | null) {
  return {
    // Lojas com domínio próprio também chamam: aceita qualquer site https (quem decide o acesso é o login).
    'Access-Control-Allow-Origin': origem && (ORIGENS.includes(origem) || origem.startsWith('https://')) ? origem : ORIGENS[0],
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req) => {
  const cors = cabecalhos(req.headers.get('Origin'));
  const responder = (dados: unknown, status: number) =>
    new Response(JSON.stringify(dados), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return responder({ painel: 'metodo' }, 405);

  // 1. Quem é: a sessão do Google (token do Supabase Auth).
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: usuario, error: erroSessao } = await admin.auth.getUser(jwt);
  if (!usuario?.user) {
    console.warn('sessão recusada:', erroSessao?.message ?? 'sem usuário');
    return responder({ painel: 'acesso' }, 401);
  }

  let pedido: { loja?: string; caminho?: string; metodo?: string; corpo?: unknown };
  try { pedido = await req.json(); } catch { return responder({ painel: 'pedido' }, 400); }

  // 2. Está aprovado e é dono desta loja (ou administrador)? Conferido a cada chamada:
  // tirar o acesso corta na hora.
  const eu = usuario.user.id;
  // O banco às vezes recusa uma consulta com a chave do servidor por um instante (401 do
  // PostgREST em 04/12/2026, sem motivo do nosso lado). Erro de consulta não é "sem acesso":
  // tenta de novo e, se continuar, responde 503 temporário (o painel repete sem deslogar).
  const consultar = async () => {
    for (let tentativa = 1; ; tentativa++) {
      const [m, l] = await Promise.all([
        admin.from('catalogo_membros').select('situacao, admin').eq('user_id', eu).maybeSingle(),
        admin.from('catalogo_lojas').select('repo, dono_id, bloqueada').eq('slug', pedido.loja ?? 'catalogo').maybeSingle(),
      ]);
      if (!m.error && !l.error) return { membro: m.data, loja: l.data };
      console.warn(`consulta ao banco falhou (tentativa ${tentativa}):`, m.error?.message ?? '', l.error?.message ?? '');
      if (tentativa === 3) return null;
      await new Promise((r) => setTimeout(r, 300 * tentativa));
    }
  };
  const lido = await consultar();
  if (!lido) return responder({ painel: 'temporario' }, 503);
  const { membro, loja } = lido;
  if (membro?.situacao !== 'aprovado') {
    console.warn('conta não aprovada:', membro?.situacao ?? 'sem cadastro');
    return responder({ painel: 'acesso' }, 401);
  }
  if (!loja || !loja.repo.startsWith(CONTA)) return responder({ painel: 'loja' }, 404);
  if (!membro.admin && loja.dono_id !== eu) return responder({ painel: 'loja' }, 403);
  // Loja bloqueada (ex.: falta de pagamento): o dono não lê nem grava; o administrador sim.
  if (!membro.admin && loja.bloqueada) return responder({ painel: 'bloqueada' }, 403);

  // 3. Só as chamadas do painel.
  const metodo = pedido.metodo ?? 'GET';
  const caminho = pedido.caminho ?? '';
  if (!PERMITIDOS.some(([m, padrao]) => m === metodo && padrao.test(caminho))) return responder({ painel: 'caminho' }, 403);
  // Só os arquivos que o painel grava, e SVG sem código (ver regras.ts).
  if (caminho === '/git/trees' && !arvorePermitida(pedido.corpo)) return responder({ painel: 'arquivo' }, 403);
  if (caminho === '/git/blobs' && !blobPermitido(pedido.corpo)) return responder({ painel: 'arquivo' }, 403);

  const token = Deno.env.get('GITHUB_TOKEN');
  if (!token) return responder({ painel: 'sem-chave' }, 503);

  const resposta = await fetch(`https://api.github.com/repos/${loja.repo}${caminho}`, {
    method: metodo,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'painel-catalogo',
      ...(pedido.corpo ? { 'Content-Type': 'application/json' } : {}),
    },
    body: pedido.corpo ? JSON.stringify(pedido.corpo) : undefined,
  });
  // Chave do servidor recusada pelo GitHub: avisa diferente de "sem acesso ao painel".
  if (resposta.status === 401 || resposta.status === 403) return responder({ painel: 'chave' }, 502);
  return new Response(await resposta.text(), { status: resposta.status, headers: { ...cors, 'Content-Type': 'application/json' } });
});
