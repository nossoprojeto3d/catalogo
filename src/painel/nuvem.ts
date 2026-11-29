import { createClient, type Session } from '@supabase/supabase-js';

// Projeto Supabase compartilhado com o financeiro e o Achadinhos: o catálogo usa só as
// tabelas e funções com prefixo `catalogo_`. A chave abaixo é pública (publishable):
// quem pode ler e gravar é decidido pelas regras do banco, não por ela.
export const URL_SUPABASE = 'https://sruvkpqzpjqeqkesqffq.supabase.co';
export const CHAVE_PUBLICA = 'sb_publishable_oETMODMZSazY4tWIYmOWLw_aqT6zY9l';

export const nuvem = createClient(URL_SUPABASE, CHAVE_PUBLICA, {
  auth: { flowType: 'pkce', storageKey: 'np3d_catalogo_sessao' },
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
export async function entrarComGoogle() {
  const { error } = await nuvem.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw new Error('Não foi possível abrir o login do Google. Tente de novo.');
}

export const sairDaConta = async () => { await nuvem.auth.signOut(); };

export type Entrada = { membro: Membro; pode: boolean };

// Na primeira entrada cria o pedido (fica pendente). Se o Gmail é o dono cadastrado de uma
// loja, o banco já aprova e liga a conta à loja. `pode`: abre o painel desta loja.
export async function entrarNaLoja(): Promise<Entrada> {
  const { data, error } = await nuvem.rpc('catalogo_entrar', { loja: LOJA });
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

export type Loja = { slug: string; nome: string; repo: string; dono_email: string; dono_id: string | null; criada_em: string };
export type LojaNova = { nome: string; slug: string; email: string; whatsapp: string; instagram: string };
export type LojaCriada = { slug: string; site: string; painel: string };

export const siteDaLoja = (slug: string) => `https://nossoprojeto3d.com.br/${slug}/`;

// Endereço a partir do nome: "Loja do Lucca!" -> "loja-do-lucca".
export const enderecoDoNome = (nome: string) =>
  nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+/, '').slice(0, 30).replace(/-+$/, '');

export async function listarLojas(): Promise<Loja[]> {
  const { data, error } = await nuvem.from('catalogo_lojas').select('*').order('criada_em');
  if (error) throw new Error('Não foi possível carregar as lojas.');
  return data as Loja[];
}

// Cria o repositório, liga o site e cadastra o dono (função catalogo-lojas). Leva de 10 a 40 segundos.
export async function criarLoja(loja: LojaNova): Promise<LojaCriada> {
  const { data, error } = await nuvem.functions.invoke('catalogo-lojas', { body: loja });
  if (error) {
    const resposta = (error as { context?: Response }).context;
    const corpo = resposta ? await resposta.json().catch(() => null) : null;
    throw new Error(corpo?.erro ?? 'Não foi possível criar a loja. Verifique a internet e tente de novo.');
  }
  return data as LojaCriada;
}
