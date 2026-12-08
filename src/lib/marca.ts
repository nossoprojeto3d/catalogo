// Identidade do catálogo (nome, logo e cores): fica em public/catalogo.json (chave `marca`)
// e é editada no painel, aba Identidade. As contas de cor não usam rede nem tela: dá para testar.

export type Marca = {
  nome: string;
  // Topo, rodapé e barra de baixo no celular.
  corBarra: string;
  // Botões e seleção.
  corDestaque: string;
  // Caminho dentro do site ('logo.svg' ou 'marca/logo-<versão>.svg|png').
  logo: string;
  // Largura ÷ altura da logo.
  proporcao: number;
  // 'texto': a logo vira uma silhueta na cor do texto da barra. 'original': mostra como foi enviada.
  logoCores: 'texto' | 'original';
  // Ícone do atalho no iPhone (180 px) e da aba do navegador (64 px), gerados no painel.
  icone: string;
  favicon: string;
};

export const MARCA_PADRAO: Marca = {
  nome: 'Nosso Projeto 3D',
  corBarra: '#c6f432',
  corDestaque: '#c6f432',
  logo: 'logo.svg',
  proporcao: 1500 / 1764,
  logoCores: 'texto',
  icone: 'apple-touch-icon.png',
  favicon: 'favicon.png',
};

// Logo e cores com que o modelo de loja (nossoprojeto3d/catalogo-modelo) chega. O nome não
// conta: a criação da loja já troca. Enquanto for assim, o dono ainda não pôs a marca dele.
export const MARCA_DO_MODELO = { corBarra: '#23261c', corDestaque: '#c6f432', logo: 'logo.svg', proporcao: 1 };
export function marcaDoModelo(parcial?: Partial<Marca> | null) {
  const m = completarMarca(parcial);
  return m.corBarra === MARCA_DO_MODELO.corBarra && m.corDestaque === MARCA_DO_MODELO.corDestaque && m.logo === MARCA_DO_MODELO.logo && m.proporcao === MARCA_DO_MODELO.proporcao;
}

export const PASTA_MARCA = 'marca';
export const NOME_MAXIMO = 40;

export const corValida = (cor: unknown): cor is string => typeof cor === 'string' && /^#[0-9a-f]{6}$/i.test(cor);

export function completarMarca(parcial?: Partial<Marca> | null): Marca {
  const p = parcial ?? {};
  const texto = (v: unknown, padrao: string) => (typeof v === 'string' && v.trim() ? v.trim() : padrao);
  const proporcao = Number(p.proporcao);
  return {
    nome: texto(p.nome, MARCA_PADRAO.nome).slice(0, NOME_MAXIMO),
    corBarra: corValida(p.corBarra) ? p.corBarra.toLowerCase() : MARCA_PADRAO.corBarra,
    corDestaque: corValida(p.corDestaque) ? p.corDestaque.toLowerCase() : MARCA_PADRAO.corDestaque,
    logo: texto(p.logo, MARCA_PADRAO.logo),
    proporcao: proporcao > 0.1 && proporcao < 10 ? proporcao : MARCA_PADRAO.proporcao,
    logoCores: p.logoCores === 'original' ? 'original' : 'texto',
    icone: texto(p.icone, MARCA_PADRAO.icone),
    favicon: texto(p.favicon, MARCA_PADRAO.favicon),
  };
}

/* ---------- cores ---------- */

const TEXTO = '#23261c';
const BRANCO = '#ffffff';
const FUNDO = '#f8f9f4';

const canais = (cor: string) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
const hex = (rgb: number[]) => `#${rgb.map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`;

export function luz(cor: string): number {
  const [r, g, b] = canais(cor).map((c) => c / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

// t = 0 devolve `cor`; t = 1 devolve `alvo`.
export function misturar(cor: string, alvo: string, t: number): string {
  const a = canais(cor);
  const b = canais(alvo);
  return hex(a.map((c, i) => c + (b[i] - c) * t));
}

// Texto por cima de uma cor: grafite ou branco, o que tiver mais contraste.
export const textoSobre = (cor: string) => (contraste(cor, TEXTO) >= contraste(cor, BRANCO) ? TEXTO : BRANCO);

// Cor de meio-tom: nem grafite nem branco ficam bem legíveis por cima.
export const poucoContraste = (cor: string) => contraste(cor, textoSobre(cor)) < 4.5;

// Versão da cor que dá para ler como texto no fundo claro do site (contraste 4,5).
export function corDeTexto(cor: string): string {
  for (let t = 0; t <= 1; t += 0.05) {
    const tom = misturar(cor, TEXTO, t);
    if (contraste(tom, FUNDO) >= 4.5) return tom;
  }
  return TEXTO;
}

// Variáveis de cor do site (as mesmas do @theme em styles.css). Com as cores padrão, os
// valores ficam iguais aos de lá.
export function variaveisDaMarca(m: Pick<Marca, 'corBarra' | 'corDestaque'>): Record<string, string> {
  const padrao = m.corBarra === MARCA_PADRAO.corBarra && m.corDestaque === MARCA_PADRAO.corDestaque;
  const sobreBarra = textoSobre(m.corBarra);
  const sobreDestaque = textoSobre(m.corDestaque);
  return {
    '--color-barra': m.corBarra,
    '--color-sobre-barra': sobreBarra,
    '--color-barra-linha': padrao ? '#a9d41f' : misturar(m.corBarra, sobreBarra === BRANCO ? BRANCO : '#000000', 0.15),
    '--color-acento': m.corDestaque,
    '--color-acento-forte': padrao ? '#b2e01c' : misturar(m.corDestaque, '#000000', 0.1),
    '--color-acento-escuro': padrao ? '#4a6400' : corDeTexto(m.corDestaque),
    '--color-sobre-acento': sobreDestaque,
    '--np3d-aviso-acento': m.corDestaque,
    '--np3d-aviso-sobre-acento': sobreDestaque,
  };
}

/* ---------- em uso no site ---------- */

let atual: Marca = MARCA_PADRAO;
export const marca = () => atual;

const CHAVE_LEMBRADA = 'np3d_marca';

// Endereço de um arquivo do site. Na demonstração, a imagem enviada fica no navegador.
export function enderecoNoSite(caminho: string): string {
  if (/^https:\/\//.test(caminho)) return caminho; // marca de outra loja (entrada da ponte de login)
  if (import.meta.env.VITE_DEMO) {
    try {
      const salvas = JSON.parse(localStorage.getItem('np3d_demo_imagens') ?? '{}') as Record<string, string>;
      if (salvas[caminho]) return salvas[caminho];
    } catch { /* sem demonstração salva */ }
  }
  return `${import.meta.env.BASE_URL}${caminho}`;
}

export type DesenhoLogo = { url: string; proporcao: number; original: boolean };
export const desenhoDaLogo = (m: Marca = atual, endereco: (caminho: string) => string = enderecoNoSite): DesenhoLogo =>
  ({ url: endereco(m.logo), proporcao: m.proporcao, original: m.logoCores === 'original' });

function trocarLink(rel: string, href: string) {
  let link = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!link) {
    link = document.createElement('link');
    link.rel = rel;
    document.head.append(link);
  }
  if (link.getAttribute('href') !== href) link.href = href;
}

// Pinta a página com a marca. `titulo` troca o nome no título da aba (só no site).
// `lembrar: false` não guarda a marca (ex.: marca de outra loja mostrada na ponte de login).
export function aplicarMarca(parcial?: Partial<Marca> | null, { titulo = true, lembrar = true } = {}) {
  atual = completarMarca(parcial);
  const raiz = document.documentElement;
  for (const [nome, valor] of Object.entries(variaveisDaMarca(atual))) raiz.style.setProperty(nome, valor);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', atual.corBarra);
  if (titulo) {
    document.title = document.title.replace(/ - .*$/, ` - ${atual.nome}`);
    trocarLink('icon', enderecoNoSite(atual.favicon));
    trocarLink('apple-touch-icon', enderecoNoSite(atual.icone));
  }
  if (lembrar) try { localStorage.setItem(CHAVE_LEMBRADA, JSON.stringify(atual)); } catch { /* navegador sem espaço */ }
}

// Antes do catálogo chegar, usa a marca da última visita (evita piscar com as cores padrão).
export function aplicarMarcaLembrada(opcoes?: { titulo?: boolean }) {
  try {
    const lembrada = localStorage.getItem(CHAVE_LEMBRADA);
    if (lembrada) aplicarMarca(JSON.parse(lembrada) as Partial<Marca>, opcoes);
  } catch { /* sem marca guardada */ }
}
