import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import type { Cobranca, MinhaMensalidade } from './cobranca';
import type { Motivo } from './erros';
import { PEDIDO_DA_PONTE } from './ponte';

// Projeto Supabase compartilhado com o financeiro e o Achadinhos: o catálogo usa só as
// tabelas e funções com prefixo `catalogo_`. A chave abaixo é pública (publishable):
// quem pode ler e gravar é decidido pelas regras do banco, não por ela.
export const URL_SUPABASE = 'https://sruvkpqzpjqeqkesqffq.supabase.co';
export const CHAVE_PUBLICA = 'sb_publishable_oETMODMZSazY4tWIYmOWLw_aqT6zY9l';

export const nuvem = createClient(URL_SUPABASE, CHAVE_PUBLICA, {
  // Durante a ponte de login (ponte.ts) quem lê a volta do Google é o cliente da ponte.
  auth: { flowType: 'pkce', storageKey: 'np3d_catalogo_sessao', detectSessionInUrl: !PEDIDO_DA_PONTE },
});

// Qual loja este site é (o repositório de dados dela monta o site com VITE_LOJA). A Nosso Projeto é 'catalogo'.
export const LOJA: string = import.meta.env.VITE_LOJA || 'catalogo';

export type Situacao = 'pendente' | 'aprovado' | 'recusado';

export type Membro = {
  user_id: string;
  email: string;
  nome: string;
  foto: string;
  situacao: Situacao;
  admin: boolean;
  criado_em: string;
  decidido_em: string | null;
};

export const lerSessao = async (): Promise<Session | null> => (await nuvem.auth.getSession()).data.session;

// Volta para a mesma página do painel depois do Google (o endereço precisa estar liberado no Supabase).
export async function entrarComGoogle(cliente: SupabaseClient = nuvem) {
  const { error } = await cliente.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw new Error('Não foi possível abrir o login do Google. Tente de novo.');
}

// Domínio próprio da loja, lido do banco (só o administrador grava). O dono lê a própria loja
// depois de `entrarNaLoja`; o administrador lê todas. Ninguém mais lê: devolve undefined.
export async function dominioDaLoja(loja: string, cliente: SupabaseClient): Promise<string | null | undefined> {
  const { data, error } = await cliente.from('catalogo_lojas').select('dominio').eq('slug', loja).maybeSingle();
  if (error) throw new Error('Não foi possível conferir o endereço da loja. Tente de novo.');
  return data ? (data.dominio as string | null) : undefined;
}

export const sairDaConta = async () => { await nuvem.auth.signOut(); };

// Login pelo botão oficial do Google (Google Identity Services): a janela do Google mostra o
// endereço do site (nossoprojeto3d.com.br ou o domínio da loja), e não o do Supabase.
// O site precisa estar em "Origens JavaScript autorizadas" do cliente OAuth no Google Cloud.
export const ID_CLIENTE_GOOGLE = '337412712998-lvhhffg8g4gc1e4mqcan6h6giqs9ldcq.apps.googleusercontent.com';

// O Google recebe o nonce cifrado (SHA-256) e o Supabase confere com o original.
export async function criarNonce(): Promise<{ original: string; cifrado: string }> {
  const original = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(original));
  const cifrado = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  return { original, cifrado };
}

export async function entrarComTokenDoGoogle(credencial: string, nonce: string, cliente: SupabaseClient = nuvem) {
  const { error } = await cliente.auth.signInWithIdToken({ provider: 'google', token: credencial, nonce });
  if (error) throw new Error('O login com o Google não foi concluído. Tente de novo.');
}

// `bloqueada`: a loja deste dono foi bloqueada pelo administrador (ex.: falta de pagamento).
export type Entrada = { membro: Membro; pode: boolean; bloqueada?: boolean };

// Na primeira entrada cria o pedido (fica pendente). Se o Gmail é o dono cadastrado de uma
// loja, o banco já aprova e liga a conta à loja. `pode`: abre o painel desta loja.
export async function entrarNaLoja(loja = LOJA, cliente: SupabaseClient = nuvem): Promise<Entrada> {
  const { data, error } = await cliente.rpc('catalogo_entrar', { loja });
  if (error || !data) throw new Error('Não foi possível conferir o seu acesso. Verifique a internet e tente de novo.');
  return data as Entrada;
}

// Só o administrador recebe a lista inteira; os outros recebem só o próprio cadastro.
export async function listarMembros(): Promise<Membro[]> {
  const { data, error } = await nuvem.from('catalogo_membros').select('*').order('criado_em', { ascending: false });
  if (error) throw new Error('Não foi possível carregar os cadastros.');
  return data as Membro[];
}

export async function decidir(alvo: string, nova: Situacao): Promise<Membro> {
  const { data, error } = await nuvem.rpc('catalogo_decidir', { alvo, nova });
  if (error || !data) throw new Error('Não foi possível salvar a decisão. Tente de novo.');
  return data as Membro;
}

export const primeiroNome = (m: Pick<Membro, 'nome' | 'email'>) => m.nome.trim().split(/\s+/)[0] || m.email.split('@')[0];

/* ---------- lojas (só o administrador) ---------- */

export type Loja = { slug: string; nome: string; repo: string; dono_email: string; dono_id: string | null; criada_em: string; bloqueada: boolean; bloqueada_em: string | null; dominio: string | null };
export type LojaNova = { nome: string; slug: string; email: string; whatsapp: string; instagram: string };
export type LojaCriada = { slug: string; site: string; painel: string };

// Endereço do site: o domínio próprio, se tiver; senão nossoprojeto3d.com.br/<slug>/.
export const siteDaLoja = (l: { slug: string; dominio?: string | null }) => (l.dominio ? `https://${l.dominio}/` : `https://nossoprojeto3d.com.br/${l.slug}/`);

// Endereço a partir do nome: "Loja do Lucca!" -> "loja-do-lucca".
export const enderecoDoNome = (nome: string) =>
  nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 30).replace(/-+$/, '');

export async function listarLojas(): Promise<Loja[]> {
  const { data, error } = await nuvem.from('catalogo_lojas').select('*').order('criada_em');
  if (error) throw new Error('Não foi possível carregar as lojas.');
  return data as Loja[];
}

// Chama a função catalogo-lojas e devolve a mensagem de erro dela, em português.
async function chamarLojas<T>(corpo: Record<string, unknown>, erroPadrao: string): Promise<T> {
  const { data, error } = await nuvem.functions.invoke('catalogo-lojas', { body: corpo });
  if (error) {
    const resposta = (error as { context?: Response }).context;
    const json = resposta ? await resposta.json().catch(() => null) : null;
    throw new Error(json?.erro ?? erroPadrao);
  }
  return data as T;
}

// Cria o repositório, liga o site e cadastra o dono. Leva de 10 a 40 segundos.
export const criarLoja = (loja: LojaNova) =>
  chamarLojas<LojaCriada>(loja, 'Não foi possível criar a loja. Verifique a internet e tente de novo.');

// Bloqueia (site mostra o aviso, dono perde o painel) ou desbloqueia. O site muda em 1 a 2 minutos.
export const bloquearLoja = (slug: string, bloquear: boolean) =>
  chamarLojas<{ slug: string; bloqueada: boolean }>({ acao: bloquear ? 'bloquear' : 'desbloquear', slug }, 'Não foi possível mudar o bloqueio. Tente de novo.');

// Apaga o site, os dados e o cadastro do dono. Não tem volta. `confirmacao` = endereço da loja.
export const apagarLoja = (slug: string, confirmacao: string) =>
  chamarLojas<{ slug: string; apagada: boolean }>({ acao: 'apagar', slug, confirmacao }, 'Não foi possível apagar a loja. Tente de novo.');

// Liga o domínio próprio (ou volta ao endereço da Nosso Projeto, com `dominio` vazio). O site é remontado em 1 a 2 minutos.
export const mudarDominio = (slug: string, dominio: string) =>
  chamarLojas<{ slug: string; dominio: string | null; site: string }>({ acao: 'dominio', slug, dominio }, 'Não foi possível mudar o domínio. Tente de novo.');

// Estado do cadeado do domínio no GitHub; liga o "HTTPS obrigatório" quando o cadeado sai (dominio.ts).
export const conferirDominioNoGithub = (slug: string) =>
  chamarLojas<{ dominio: string; certificado: string | null; httpsObrigatorio: boolean }>({ acao: 'conferir-dominio', slug }, 'Não foi possível conferir o domínio no GitHub.');

/* ---------- lembretes de cobrança (só o administrador) ---------- */

export async function listarCobrancas(): Promise<Cobranca[]> {
  const { data, error } = await nuvem.from('catalogo_cobrancas').select('slug, valor, vence, cortesia, dominio_vence, anotacao');
  if (error) throw new Error('Não foi possível carregar as cobranças.');
  return (data ?? []).map((c) => ({ ...c, valor: c.valor === null ? null : Number(c.valor) })) as Cobranca[];
}

export async function salvarCobranca(c: Cobranca): Promise<void> {
  const { error } = await nuvem.from('catalogo_cobrancas').upsert({ ...c, atualizado_em: new Date().toISOString() });
  if (error) throw new Error('Não foi possível salvar a cobrança. Tente de novo.');
}

// Valor e vencimento da mensalidade da própria loja, para o aviso do dono. Sem cobrança, cortesia
// ou falha: null (o aviso só não aparece).
export async function minhaMensalidade(): Promise<MinhaMensalidade | null> {
  try {
    const { data, error } = await nuvem.rpc('catalogo_minha_mensalidade', { p_loja: LOJA });
    const linha = !error && Array.isArray(data) ? data[0] : null;
    return linha?.vence ? { valor: linha.valor == null ? null : Number(linha.valor), vence: linha.vence } : null;
  } catch {
    return null;
  }
}

/* ---------- erros das lojas ---------- */

export type ErroDaLoja = {
  id: number; slug: string; nome: string; motivo: Motivo; status: number; tela: string; aparelho: string;
  vezes: number; criado_em: string; ultimo_em: string; resolvido_em: string | null;
  loja: { nome: string; dominio: string | null } | null;
};

// O dono da loja registra a falha (o banco só aceita na loja dele). Devolve se o aviso chegou.
export async function avisarErro(motivo: Motivo, status: number, tela: string, aparelho: string): Promise<boolean> {
  try {
    const { data, error } = await nuvem.rpc('catalogo_avisar_erro', { p_loja: LOJA, p_motivo: motivo, p_status: status, p_tela: tela, p_aparelho: aparelho });
    if (error || data !== true) return false;
    // O e-mail para o administrador sai pela função; se falhar, o erro já está no painel dele.
    void nuvem.functions.invoke('catalogo-erros').catch(() => undefined);
    return true;
  } catch {
    return false;
  }
}

// Só o administrador lê e resolve (regra do banco).
export async function listarErros(): Promise<ErroDaLoja[]> {
  const { data, error } = await nuvem.from('catalogo_erros').select('*, loja:catalogo_lojas(nome, dominio)').order('ultimo_em', { ascending: false }).limit(100);
  if (error) throw new Error('Não foi possível carregar os erros das lojas.');
  return data as ErroDaLoja[];
}

export async function resolverErro(id: number): Promise<string> {
  const resolvido_em = new Date().toISOString();
  const { data, error } = await nuvem.from('catalogo_erros').update({ resolvido_em }).eq('id', id).select('id');
  if (error || !data?.length) throw new Error('Não foi possível marcar como resolvido. Tente de novo.');
  return resolvido_em;
}
