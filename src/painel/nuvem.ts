import { createClient, type Session } from '@supabase/supabase-js';

// Projeto Supabase compartilhado com o financeiro e o Achadinhos: o catálogo usa só as
// tabelas e funções com prefixo `catalogo_`. A chave abaixo é pública (publishable):
// quem pode ler e gravar é decidido pelas regras do banco, não por ela.
export const URL_SUPABASE = 'https://sruvkpqzpjqeqkesqffq.supabase.co';
export const CHAVE_PUBLICA = 'sb_publishable_oETMODMZSazY4tWIYmOWLw_aqT6zY9l';

export const nuvem = createClient(URL_SUPABASE, CHAVE_PUBLICA, {
  auth: { flowType: 'pkce', storageKey: 'np3d_catalogo_sessao' },
});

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

// Cria o pedido de acesso na primeira entrada (fica pendente) e devolve a situação atual.
export async function pedirAcesso(): Promise<Membro> {
  const { data, error } = await nuvem.rpc('catalogo_pedir_acesso');
  if (error || !data) throw new Error('Não foi possível conferir o seu acesso. Verifique a internet e tente de novo.');
  return data as Membro;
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
