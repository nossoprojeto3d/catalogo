// Banners e configurações da loja: ficam em public/catalogo.json (chaves `banners` e `loja`)
// e são editados pelo painel. Sem rede e sem tela: dá para testar sozinho.

// Banner do início, montado por código (como os banners de antes): modelo, textos, cor de fundo
// e fotos de peças do catálogo. Editado no painel, aba Banners.
export type ModeloBanner = 'arco' | 'cartao' | 'dupla';
export type Banner = {
  id: string;
  ativo: boolean;
  // arco: foto num arco (Natal); cartao: foto inclinada com círculo atrás (Fé); dupla: duas fotos (Criançada).
  modelo: ModeloBanner;
  titulo: string;
  // Frase de apoio: só aparece no computador.
  texto: string;
  botao: string;
  // '#produtos', '#brindes' ou '#categoria/<nome>'.
  destino: string;
  // Cor de fundo (#rrggbb). A cor dos textos e do botão sai dela.
  fundo: string;
  // Códigos das peças cujas fotos aparecem (1 no arco e no cartão, 2 na dupla).
  fotos: string[];
  // Enfeites: varal de bolinhas de Natal no topo e estrelas.
  varal: boolean;
  estrelas: boolean;
};

export const FOTOS_DO_MODELO: Record<ModeloBanner, number> = { arco: 1, cartao: 1, dupla: 2 };

// Altura do banner numa tela de `largura` px (a mesma das classes do banner: 232 no celular, 420 a partir de 768).
export const alturaDoBanner = (largura: number) => (largura < 768 ? 232 : 420);

const MODELOS: ModeloBanner[] = ['arco', 'cartao', 'dupla'];

// Arquivo antigo ou campo faltando: cada campo cai num valor que não quebra a tela.
export function completarBanner(b: Partial<Banner> & { id: string }): Banner {
  const texto = (v: unknown) => (typeof v === 'string' ? v : '');
  return {
    id: b.id,
    ativo: b.ativo !== false,
    modelo: MODELOS.includes(b.modelo as ModeloBanner) ? (b.modelo as ModeloBanner) : 'arco',
    titulo: texto(b.titulo),
    texto: texto(b.texto),
    botao: texto(b.botao),
    destino: texto(b.destino),
    fundo: /^#[0-9a-f]{6}$/i.test(b.fundo ?? '') ? b.fundo!.toLowerCase() : '#17492f',
    fotos: Array.isArray(b.fotos) ? b.fotos.filter((f) => typeof f === 'string' && f) : [],
    varal: b.varal === true,
    estrelas: b.estrelas === true,
  };
}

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
  // false: a loja vende só peças (sem página de brindes, combos nem os cartões do início).
  vendeBrindes: boolean;
  categoriasBrindes: string[];
  combos: Combo[];
  avisos: Aviso[];
  // "Antes de pedir" (garantia, cuidados...). Lista vazia: a seção some.
  antesDePedir: ItemAntesDePedir[];
};

export type ItemAntesDePedir = { titulo: string; texto: string };

// Política de garantia da Nosso Projeto 3D (texto da versão anterior, só com os travessões
// trocados por dois-pontos). Não mudar sem combinar. Loja nova traz os próprios itens no catalogo.json.
export const ANTES_DE_PEDIR_PADRAO: ItemAntesDePedir[] = [
  {
    titulo: 'Garantia',
    texto: 'A garantia é válida exclusivamente para defeitos de fabricação. Não cobre danos decorrentes de quedas, mau uso, alterações, exposição ao calor ou uso inadequado do produto.',
  },
  {
    titulo: 'Cuidados com o produto',
    texto: 'Evite exposição prolongada a altas temperaturas, calor intenso e sol direto, que podem deformar ou alterar o material.',
  },
  {
    titulo: 'Produtos articulados',
    texto: 'As articulações são projetadas para movimento. Manuseie com cuidado e não force além do movimento natural da peça, evitando danos.',
  },
  {
    titulo: 'Cores, imagens e acabamento',
    texto: 'As imagens são referências: cores, tonalidades e efeitos podem variar em relação à peça física, especialmente em filamentos multicoloridos (duo color/tricolor), cuja posição das cores e transições muda a cada impressão. Pequenas marcas de camada, variações de acabamento e medidas aproximadas fazem parte do processo de impressão 3D e não são consideradas defeito: cada peça é única. Consulte a disponibilidade de cores antes de fechar o pedido.',
  },
];

// Os itens são os da Nosso Projeto (compara o conteúdo: depois de salvo pelo painel, o arquivo traz uma cópia).
export const ehAntesDePedirPadrao = (itens: ItemAntesDePedir[]) => JSON.stringify(itens) === JSON.stringify(ANTES_DE_PEDIR_PADRAO);

export const LOJA_PADRAO: Loja = {
  whatsapp: '5562993152843',
  instagram: 'nossoprojeto3d',
  portas: {
    voce: { titulo: 'Para você ou para presentear', texto: 'Uma ou mais peças.', acao: 'Ver peças' },
    brindes: { titulo: 'Brindes para seus clientes', texto: 'Combos de 10, 30 e 50 unidades.', acao: 'Ver combos' },
  },
  rodape: { regiao: 'Atendemos Goiânia e região', envio: 'Enviamos para todo o Brasil' },
  vendeBrindes: true,
  categoriasBrindes: ['Brindes'],
  combos: [{ quantidade: 10, desconto: 5 }, { quantidade: 30, desconto: 10 }, { quantidade: 50, desconto: 15 }],
  avisos: [],
  antesDePedir: ANTES_DE_PEDIR_PADRAO,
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
    // Campo que existe no arquivo vale como está, mesmo vazio: loja nova nunca herda o contato da Nosso Projeto.
    whatsapp: texto(p.whatsapp, LOJA_PADRAO.whatsapp).replace(/\D/g, ''),
    instagram: texto(p.instagram, LOJA_PADRAO.instagram).replace(/^@/, '').trim(),
    portas: { voce: porta(p.portas?.voce, LOJA_PADRAO.portas.voce), brindes: porta(p.portas?.brindes, LOJA_PADRAO.portas.brindes) },
    rodape: { regiao: texto(p.rodape?.regiao, LOJA_PADRAO.rodape.regiao), envio: texto(p.rodape?.envio, LOJA_PADRAO.rodape.envio) },
    vendeBrindes: p.vendeBrindes !== false,
    categoriasBrindes: Array.isArray(p.categoriasBrindes) ? p.categoriasBrindes.filter((c) => typeof c === 'string') : LOJA_PADRAO.categoriasBrindes,
    combos: combos.length ? combos : LOJA_PADRAO.combos,
    avisos: Array.isArray(p.avisos) ? p.avisos : [],
    antesDePedir: Array.isArray(p.antesDePedir)
      ? p.antesDePedir.filter((i) => i && typeof i.titulo === 'string' && i.titulo.trim() && typeof i.texto === 'string').map((i) => ({ titulo: i.titulo, texto: i.texto }))
      : ANTES_DE_PEDIR_PADRAO,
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
// Loja que vende só peças: a categoria de brindes vira uma categoria comum, sem combo.
export const ehCategoriaDeBrindes = (categoria: string) => atual.vendeBrindes && atual.categoriasBrindes.includes(categoria);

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
  if (destino === '#brindes') return categorias.some((c) => ehCategoriaDeBrindes(c.nome) && c.produtos.length > 0);
  const nome = destino.startsWith('#categoria/') ? decodeURIComponent(destino.slice('#categoria/'.length)) : '';
  return categorias.some((c) => c.nome === nome && c.produtos.length > 0);
}

// No ar: ligado, com imagem e com destino que tem peças (categoria vazia não aparece no site).
export function bannersVisiveis(banners: Banner[] | undefined, categorias: CategoriaComPecas[]): Banner[] {
  return (banners ?? []).map(completarBanner).filter((b) => b.ativo && b.titulo && b.fotos.length >= FOTOS_DO_MODELO[b.modelo] && destinoDisponivel(b.destino, categorias));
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
