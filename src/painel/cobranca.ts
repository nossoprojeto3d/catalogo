// Lembretes de cobrança das lojas (só o administrador vê). Nada é automático: as datas só
// servem para o aviso na tela Lojas.

export type Cobranca = {
  slug: string;
  valor: number | null;
  vence: string | null; // AAAA-MM-DD
  cortesia: boolean;
  dominio_vence: string | null; // AAAA-MM-DD
  anotacao: string | null;
};

export const cobrancaVazia = (slug: string): Cobranca => ({ slug, valor: null, vence: null, cortesia: false, dominio_vence: null, anotacao: null });

// Mensalidade avisa 7 dias antes; domínio (que vence uma vez por ano) avisa 30 dias antes.
export const AVISO_MENSALIDADE = 7;
export const AVISO_DOMINIO = 30;

export type Tom = 'atrasada' | 'perto' | 'cortesia';
export type Aviso = { tom: Tom; texto: string; dias: number };

const paraDia = (data: string) => {
  const [a, m, d] = data.split('-').map(Number);
  return Date.UTC(a, m - 1, d);
};

export const hojeLocal = (agora = new Date()) =>
  `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;

// Dias de hoje até a data (negativo: já passou).
export const diasAte = (data: string, hoje: string) => Math.round((paraDia(data) - paraDia(hoje)) / 86_400_000);

const emDias = (n: number) => (n === 1 ? '1 dia' : `${n} dias`);

function avisoDaData(data: string | null, hoje: string, antes: number, nome: string): Aviso | null {
  if (!data) return null;
  const dias = diasAte(data, hoje);
  if (dias < 0) return { tom: 'atrasada', dias, texto: `${nome} atrasad${nome === 'Domínio' ? 'o' : 'a'} ${emDias(-dias)}` };
  if (dias === 0) return { tom: 'perto', dias, texto: `${nome} vence hoje` };
  if (dias <= antes) return { tom: 'perto', dias, texto: `${nome} vence em ${emDias(dias)}` };
  return null;
}

// Avisos da loja, o mais urgente primeiro. Cortesia não cobra mensalidade (o domínio ainda avisa).
export function avisosDaCobranca(c: Cobranca | undefined, hoje: string, temDominio: boolean): Aviso[] {
  if (!c) return [];
  const avisos: Aviso[] = [];
  if (c.cortesia) avisos.push({ tom: 'cortesia', dias: Infinity, texto: 'Cortesia' });
  else {
    const mensalidade = avisoDaData(c.vence, hoje, AVISO_MENSALIDADE, 'Mensalidade');
    if (mensalidade) avisos.push(mensalidade);
  }
  if (temDominio) {
    const dominio = avisoDaData(c.dominio_vence, hoje, AVISO_DOMINIO, 'Domínio');
    if (dominio) avisos.push(dominio);
  }
  const peso = (a: Aviso) => (a.tom === 'atrasada' ? 0 : a.tom === 'perto' ? 1 : 2);
  return avisos.sort((a, b) => peso(a) - peso(b) || a.dias - b.dias);
}

// "Paga": o vencimento vai para o mesmo dia do mês seguinte (31/01 vira 28 ou 29/02).
export function mesSeguinte(data: string): string {
  const [a, m, d] = data.split('-').map(Number);
  const ano = m === 12 ? a + 1 : a;
  const mes = m === 12 ? 1 : m + 1;
  const ultimo = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  return `${ano}-${String(mes).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
}

export const dataCurta = (data: string) => data.split('-').reverse().join('/');

export const valorEmReais = (valor: number) => valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// "49,90", "R$ 49,90", "49.90" ou "1.234,56" -> número; vazio -> null; inválido -> NaN.
export function lerValor(texto: string): number | null {
  const limpo = texto.replace(/R\$\s?/i, '').trim();
  if (!limpo) return null;
  const normal = limpo.includes(',') ? limpo.replace(/\./g, '').replace(',', '.') : limpo;
  const n = Number(normal);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
}

/* ---------- aviso para o dono da loja (opção A de 28/12/2026) ---------- */

export type MinhaMensalidade = { valor: number | null; vence: string };
export type AvisoDoDono = { atrasada: boolean; titulo: string; detalhe: string };

// Faixa no topo do painel do dono: 7 dias antes, no dia e depois de vencer. Fora disso, nada.
export function avisoDaMensalidade(m: MinhaMensalidade | null, hoje: string): AvisoDoDono | null {
  if (!m) return null;
  const dias = diasAte(m.vence, hoje);
  if (dias > AVISO_MENSALIDADE) return null;
  const titulo = dias < 0 ? `Sua mensalidade está atrasada há ${emDias(-dias)}`
    : dias === 0 ? 'Sua mensalidade vence hoje'
    : `Sua mensalidade vence em ${emDias(dias)}`;
  const detalhe = [m.valor != null ? valorEmReais(m.valor) : '', `dia ${dataCurta(m.vence)}`].filter(Boolean).join(' · ');
  return { atrasada: dias < 0, titulo, detalhe };
}
