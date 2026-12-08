import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { ehLocal } from './local';

// Ponte de login das lojas com domínio próprio (07/12/2026).
// O Google e o Supabase só aceitam login em endereços cadastrados um a um. Para nenhuma loja
// nova precisar de cadastro, o login sempre acontece em nossoprojeto3d.com.br (já liberado) e a
// sessão volta para o painel da loja no endereço dela:
//   1. painel em malucca3d.com.br sem sessão -> "Entrar com Google" leva à CENTRAL com ?entrar=<loja>
//   2. na CENTRAL a pessoa entra (cliente separado, que não mexe na sessão da Nosso Projeto)
//   3. a CENTRAL lê o domínio da loja no banco (só o administrador grava) e manda a sessão
//      para https://<dominio>/painel/#ponte=..., que guarda a sessão e limpa o endereço.
// A sessão nunca vai para um endereço que não seja o cadastrado da loja.

export const ENDERECO_CENTRAL = 'nossoprojeto3d.com.br';
export const PAINEL_CENTRAL = `https://${ENDERECO_CENTRAL}/catalogo/painel/`;

const CHAVE_PEDIDO = 'np3d_ponte_pedido';
const CHAVE_SESSAO = 'np3d_catalogo_ponte';
const SLUG_VALIDO = /^[a-z0-9][a-z0-9-]{0,39}$/;
const HOST_VALIDO = /^[a-z0-9.-]{3,253}$/;

// Loja publicada fora de nossoprojeto3d.com.br: o login vai pela ponte.
export const usaPonte = (host = location.hostname) => host !== ENDERECO_CENTRAL && !ehLocal(host);

export function linkDaPonte(loja: string, host = location.hostname) {
  const u = new URL(PAINEL_CENTRAL);
  u.searchParams.set('entrar', loja);
  u.searchParams.set('de', host); // só para mostrar a marca da loja na entrada
  return u.toString();
}

export type Pedido = { loja: string; de: string };

// Pedido de login vindo de outra loja. Fica guardado na aba porque o login de reserva sai
// para o Google e volta sem o ?entrar.
function lerPedido(): Pedido | null {
  if (typeof location === 'undefined' || (location.hostname !== ENDERECO_CENTRAL && !ehLocal(location.hostname))) return null;
  const busca = new URLSearchParams(location.search);
  const loja = busca.get('entrar');
  if (loja !== null) {
    const de = busca.get('de') ?? '';
    if (!SLUG_VALIDO.test(loja)) return null;
    const pedido = { loja, de: HOST_VALIDO.test(de) ? de : '' };
    try { sessionStorage.setItem(CHAVE_PEDIDO, JSON.stringify(pedido)); } catch { /* sem espaço */ }
    history.replaceState(null, '', location.pathname);
    return pedido;
  }
  try {
    const salvo = JSON.parse(sessionStorage.getItem(CHAVE_PEDIDO) ?? 'null') as Pedido | null;
    return salvo && SLUG_VALIDO.test(salvo.loja) ? salvo : null;
  } catch {
    return null;
  }
}

// Lido uma vez, ao carregar, antes de o supabase-js ler o endereço.
export const PEDIDO_DA_PONTE: Pedido | null = lerPedido();

// Cliente só da ponte: sessão na aba (sessionStorage), com chave própria. Assim o login feito
// para outra loja não troca nem derruba a sessão do painel da Nosso Projeto neste navegador.
let clientePonte: SupabaseClient | null = null;
export function nuvemDaPonte(url: string, chave: string): SupabaseClient {
  clientePonte ??= createClient(url, chave, {
    auth: { flowType: 'pkce', storageKey: CHAVE_SESSAO, storage: sessionStorage, autoRefreshToken: false, detectSessionInUrl: true },
  });
  return clientePonte;
}

// Esquece a sessão da ponte só neste navegador, sem avisar o Supabase: quem continua usando é a loja.
function esquecerPonte() {
  try {
    for (const chave of Object.keys(sessionStorage)) if (chave === CHAVE_PEDIDO || chave.startsWith(CHAVE_SESSAO)) sessionStorage.removeItem(chave);
  } catch { /* nada */ }
}

// Endereço do painel da loja, com a sessão no # (o # não vai para nenhum servidor).
export function destinoComSessao(loja: string, dominio: string | null, sessao: Session) {
  const base = dominio ? `https://${dominio}/painel/` : `https://${ENDERECO_CENTRAL}/${loja}/painel/`;
  const pacote = btoa(JSON.stringify({ a: sessao.access_token, r: sessao.refresh_token })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${base}#ponte=${pacote}`;
}

export function entregar(loja: string, dominio: string | null, sessao: Session) {
  const destino = destinoComSessao(loja, dominio, sessao);
  esquecerPonte();
  location.replace(destino);
}

// No painel da loja: pega a sessão que veio pela ponte e limpa o endereço na hora.
export function lerSessaoDaPonte(hash = location.hash): { access_token: string; refresh_token: string } | null {
  const pacote = new URLSearchParams(hash.replace(/^#/, '')).get('ponte');
  if (!pacote) return null;
  try {
    const texto = atob(pacote.replace(/-/g, '+').replace(/_/g, '/'));
    const { a, r } = JSON.parse(texto) as { a?: unknown; r?: unknown };
    return typeof a === 'string' && typeof r === 'string' && a && r ? { access_token: a, refresh_token: r } : null;
  } catch {
    return null;
  }
}
