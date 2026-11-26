// Banners e configurações da loja: ficam em public/catalogo.json (chaves `banners` e `loja`)
// e são editados pelo painel. Sem rede e sem tela: dá para testar sozinho.

// Banner do início: duas imagens prontas (computador e celular, com o texto dentro), que levam para uma página.
export type Banner = {
  id: string;
  ativo: boolean;
  // '#produtos', '#brindes' ou '#categoria/<nome>'.
  destino: string;
  // Caminhos dentro do site: 'banners/<id>-pc-<versão>.jpg' e 'banners/<id>-cel-<versão>.jpg'.
  imagem: string;
  imagemCelular: string;
  // O que a pessoa pediu para a IA (guardado para o prompt da próxima vez).
  observacoes?: string;
};

// Medidas das imagens (o dobro do tamanho na tela, para ficar nítido). As mesmas do banner de antes:
// - computador: 1920×420 na tela; telas mais estreitas cortam as laterais, mas a faixa central de
//   1240 px (2480 na imagem) aparece sempre (abaixo de 1240 px de largura o banner fica mais baixo);
// - celular (abaixo de 768 px): 375×232, aparece inteira e cresce junto com a largura.
export type TelaBanner = 'computador' | 'celular';
export const BANNER = {
  computador: { largura: 3840, altura: 840, faixaSegura: 2480 },
  celular: { largura: 750, altura: 464 },
  quebra: 768,
};

// Altura do banner numa tela de `largura` px (a mesma conta da classe ALTURA_BANNER).
export const alturaDoBanner = (largura: number) =>
  largura < BANNER.quebra ? (largura * 232) / 375 : Math.min(420, (largura * 420) / 1240);

// Imagem que aparece em cada tela; sem a do celular, vale a do computador (e vice-versa).
export const imagemDoBanner = (b: Pick<Banner, 'imagem' | 'imagemCelular'>, tela: TelaBanner) =>
  (tela === 'celular' ? b.imagemCelular || b.imagem : b.imagem || b.imagemCelular) ?? '';

// Aviso de promoção no topo de uma categoria (o antigo Kit de Natal). É só aviso: o desconto é dado no WhatsApp.
export type Aviso = {
  id: string;
  ativo: boolean;
  categoria: string;
  etiqueta: string;
  titulo: string;
  minimo: number;
  desconto: number;
  fundo: string;
};

export type Porta = { titulo: string; texto: string; acao: string };
export type Combo = { quantidade: number; desconto: number };

export type Loja = {
  // DDI 55 + DDD, só números.
  whatsapp: string;
  // Sem o @.
  instagram: string;
  portas: { voce: Porta; brindes: Porta };
  rodape: { regiao: string; envio: string };
  // Categorias que vão para "Brindes para seus clientes", com os combos.
  categoriasBrindes: string[];
  combos: Combo[];
  avisos: Aviso[];
};

export const LOJA_PADRAO: Loja = {
  whatsapp: '5562993152843',
  instagram: 'nossoprojeto3d',
  portas: {
    voce: { titulo: 'Para você ou para presentear', texto: 'Uma ou mais peças.', acao: 'Ver peças' },
    brindes: { titulo: 'Brindes para seus clientes', texto: 'Combos de 10, 30 e 50 unidades.', acao: 'Ver combos' },
  },
  rodape: { regiao: 'Atendemos Goiânia e região', envio: 'Enviamos para todo o Brasil' },
  categoriasBrindes: ['Brindes'],
  combos: [{ quantidade: 10, desconto: 5 }, { quantidade: 30, desconto: 10 }, { quantidade: 50, desconto: 15 }],
  avisos: [],
};

// Arquivo antigo ou campo faltando: vale o padrão, campo por campo.
export function completarLoja(parcial?: Partial<Loja> | null): Loja {
  const p = parcial ?? {};
  const texto = (v: unknown, padrao: string) => (typeof v === 'string' ? v : padrao);
  const porta = (v: Partial<Porta> | undefined, padrao: Porta): Porta => ({
    titulo: texto(v?.titulo, padrao.titulo),
    texto: texto(v?.texto, padrao.texto),
    acao: texto(v?.acao, padrao.acao),
  });
  const combos = Array.isArray(p.combos)
    ? p.combos.filter((c) => c && c.quantidade > 1).map((c) => ({ quantidade: Math.round(c.quantidade), desconto: Math.max(0, Math.min(90, Number(c.desconto) || 0)) })).sort((a, b) => a.quantidade - b.quantidade)
    : LOJA_PADRAO.combos;
  return {
    whatsapp: texto(p.whatsapp, LOJA_PADRAO.whatsapp).replace(/\D/g, '') || LOJA_PADRAO.whatsapp,
    instagram: texto(p.instagram, LOJA_PADRAO.instagram).replace(/^@/, '').trim() || LOJA_PADRAO.instagram,
    portas: { voce: porta(p.portas?.voce, LOJA_PADRAO.portas.voce), brindes: porta(p.portas?.brindes, LOJA_PADRAO.portas.brindes) },
    rodape: { regiao: texto(p.rodape?.regiao, LOJA_PADRAO.rodape.regiao), envio: texto(p.rodape?.envio, LOJA_PADRAO.rodape.envio) },
    categoriasBrindes: Array.isArray(p.categoriasBrindes) ? p.categoriasBrindes.filter((c) => typeof c === 'string') : LOJA_PADRAO.categoriasBrindes,
    combos: combos.length ? combos : LOJA_PADRAO.combos,
    avisos: Array.isArray(p.avisos) ? p.avisos : [],
  };
}

// A loja em uso no site e no painel. Muda quando o catálogo carrega; antes disso vale o padrão.
let atual: Loja = LOJA_PADRAO;
export const loja = () => atual;
export function definirLoja(parcial?: Partial<Loja> | null) {
  atual = completarLoja(parcial);
}

export const quantidadesCombo = () => atual.combos.map((c) => c.quantidade);
export const descontoDoCombo = (quantidade: number) => atual.combos.find((c) => c.quantidade === quantidade)?.desconto ?? 0;
export const ehCategoriaDeBrindes = (categoria: string) => atual.categoriasBrindes.includes(categoria);

// "10, 30 ou 50" (ou "e 50").
export function listarQuantidades(quantidades: number[], ultimo: 'ou' | 'e' = 'ou'): string {
  if (quantidades.length <= 1) return quantidades.join('');
  return `${quantidades.slice(0, -1).join(', ')} ${ultimo} ${quantidades.at(-1)}`;
}

/* ---------- banners ---------- */

const hexValido = (cor: string) => /^#[0-9a-f]{6}$/i.test(cor);

export function luminancia(cor: string): number {
  if (!hexValido(cor)) return 1;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Cores do texto e do selo do aviso de promoção a partir do fundo, para nunca ficar ilegível.
export type Tons = { escuro: boolean; texto: string; titulo: string; botao: string; textoBotao: string };
export function tonsDoFundo(fundo: string): Tons {
  const escuro = luminancia(fundo) < 0.2;
  if (escuro) return { escuro, texto: '#f6fbe6', titulo: '#c6f432', botao: '#c6f432', textoBotao: '#1a1d0c' };
  // Fundo limão (ou parecido): botão escuro, porque limão sobre limão some.
  const limao = luminancia(fundo) > 0.6 && parseInt(fundo.slice(3, 5), 16) > parseInt(fundo.slice(5, 7), 16) + 80;
  return limao
    ? { escuro, texto: '#1a1d0c', titulo: '#1a1d0c', botao: '#1a1d0c', textoBotao: '#f8f9f4' }
    : { escuro, texto: '#1a1d0c', titulo: '#1a1d0c', botao: '#c6f432', textoBotao: '#1a1d0c' };
}

type CategoriaComPecas = { nome: string; produtos: unknown[] };

export function destinoDisponivel(destino: string, categorias: CategoriaComPecas[]): boolean {
  if (destino === '#produtos') return true;
  if (destino === '#brindes') return categorias.some((c) => atual.categoriasBrindes.includes(c.nome) && c.produtos.length > 0);
  const nome = destino.startsWith('#categoria/') ? decodeURIComponent(destino.slice('#categoria/'.length)) : '';
  return categorias.some((c) => c.nome === nome && c.produtos.length > 0);
}

// No ar: ligado, com imagem e com destino que tem peças (categoria vazia não aparece no site).
export function bannersVisiveis(banners: Banner[] | undefined, categorias: CategoriaComPecas[]): Banner[] {
  return (banners ?? []).filter((b) => b.ativo && (b.imagem || b.imagemCelular) && destinoDisponivel(b.destino, categorias));
}

export function nomeDoDestino(destino: string): string {
  if (destino === '#produtos') return 'Para você (todas as peças)';
  if (destino === '#brindes') return 'Brindes para seus clientes';
  if (destino.startsWith('#categoria/')) return decodeURIComponent(destino.slice('#categoria/'.length));
  return '';
}

export function avisoDaCategoria(categoria: string): Aviso | null {
  return atual.avisos.find((a) => a.ativo && a.categoria === categoria && a.minimo > 0 && a.desconto > 0) ?? null;
}

export function novoId(prefixo: string): string {
  return `${prefixo}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}
