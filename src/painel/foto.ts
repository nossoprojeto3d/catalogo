import { BANNER, type TelaBanner } from '../lib/loja';
// Prepara a foto no próprio aparelho, no padrão do catálogo: 1200×900, JPEG, leve.
const LARGURA = 1200;
const ALTURA = 900;
const LIMITE_BYTES = 300 * 1024;

export function carregarImagem(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => erro(new Error('Esta imagem não abriu. Escolha outra foto em JPEG ou PNG.'));
    img.src = url;
  });
}

// Corta para 4:3 sem deformar. posX e posY (0 a 100) dizem qual parte da foto fica.
export function recorte(largura: number, altura: number, posX: number, posY: number) {
  const proporcao = LARGURA / ALTURA;
  const w = Math.min(largura, altura * proporcao);
  const h = w / proporcao;
  return { x: ((largura - w) * posX) / 100, y: ((altura - h) * posY) / 100, w, h };
}

const paraBlob = (canvas: HTMLCanvasElement, qualidade: number) =>
  new Promise<Blob>((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível preparar a foto.'))), 'image/jpeg', qualidade));

const paraBase64 = (blob: Blob) =>
  new Promise<string>((ok, erro) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result).split(',')[1]);
    leitor.onerror = () => erro(new Error('Não foi possível preparar a foto.'));
    leitor.readAsDataURL(blob);
  });

export async function prepararFoto(img: HTMLImageElement, posX: number, posY: number): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = LARGURA;
  canvas.height = ALTURA;
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Não foi possível preparar a foto.');
  const { x, y, w, h } = recorte(img.naturalWidth, img.naturalHeight, posX, posY);
  contexto.fillStyle = '#fff';
  contexto.fillRect(0, 0, LARGURA, ALTURA);
  contexto.imageSmoothingQuality = 'high';
  contexto.drawImage(img, x, y, w, h, 0, 0, LARGURA, ALTURA);
  let blob = await paraBlob(canvas, 0.84);
  for (const qualidade of [0.76, 0.68, 0.6, 0.5]) {
    if (blob.size <= LIMITE_BYTES) break;
    blob = await paraBlob(canvas, qualidade);
  }
  return paraBase64(blob);
}

// Banner do início: computador 3840×840 ou celular 750×464, recortado sem deformar. Mais pesado
// que a foto de peça, porque ocupa a largura toda da tela.
const LIMITE_BANNER: Record<TelaBanner, number> = { computador: 600 * 1024, celular: 200 * 1024 };

export async function prepararBanner(img: HTMLImageElement, posX: number, posY: number, tela: TelaBanner): Promise<string> {
  const { largura, altura } = BANNER[tela];
  const limite = LIMITE_BANNER[tela];
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Não foi possível preparar a imagem.');
  const proporcao = largura / altura;
  const w = Math.min(img.naturalWidth, img.naturalHeight * proporcao);
  const h = w / proporcao;
  contexto.fillStyle = '#fff';
  contexto.fillRect(0, 0, largura, altura);
  contexto.imageSmoothingQuality = 'high';
  contexto.drawImage(img, ((img.naturalWidth - w) * posX) / 100, ((img.naturalHeight - h) * posY) / 100, w, h, 0, 0, largura, altura);
  let blob = await paraBlob(canvas, 0.86);
  for (const qualidade of [0.8, 0.72, 0.64, 0.56]) {
    if (blob.size <= limite) break;
    blob = await paraBlob(canvas, qualidade);
  }
  return paraBase64(blob);
}

/* ---------- identidade ---------- */

const LOGO_ALTURA = 600;
const SVG_LIMITE = 200 * 1024;

export type LogoPreparada = { extensao: 'svg' | 'png'; base64: string; url: string; img: HTMLImageElement; proporcao: number };

const lerBase64 = (arquivo: Blob) => paraBase64(arquivo);

// Tamanho da imagem, mesmo de SVG sem largura e altura (usa o viewBox).
function medidas(img: HTMLImageElement, texto?: string) {
  if (img.naturalWidth && img.naturalHeight) return { w: img.naturalWidth, h: img.naturalHeight };
  const caixa = texto?.match(/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
  return caixa ? { w: Number(caixa[1]), h: Number(caixa[2]) } : { w: 1, h: 1 };
}

// Logo enviada no painel: SVG fica como está (só confere se não tem código); PNG/JPG vira PNG
// de até 600 px de altura, mantendo o fundo transparente.
export async function prepararLogo(arquivo: File): Promise<LogoPreparada> {
  const svg = arquivo.type === 'image/svg+xml' || /\.svg$/i.test(arquivo.name);
  if (svg) {
    if (arquivo.size > SVG_LIMITE) throw new Error('SVG muito pesado (mais de 200 KB). Exporte de novo, simplificado, ou envie em PNG.');
    const texto = await arquivo.text();
    if (/<script|\son\w+\s*=|javascript:|<foreignObject/i.test(texto)) throw new Error('Este SVG tem código dentro. Exporte de novo só com o desenho, ou envie em PNG.');
    const url = URL.createObjectURL(new Blob([texto], { type: 'image/svg+xml' }));
    const img = await carregarImagem(url);
    const { w, h } = medidas(img, texto);
    return { extensao: 'svg', base64: await lerBase64(new Blob([texto])), url, img, proporcao: w / h };
  }
  const original = URL.createObjectURL(arquivo);
  try {
    const img = await carregarImagem(original);
    const escala = Math.min(1, LOGO_ALTURA / img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * escala);
    canvas.height = Math.round(img.naturalHeight * escala);
    const contexto = canvas.getContext('2d');
    if (!contexto) throw new Error('Não foi possível preparar a logo.');
    contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível preparar a logo.'))), 'image/png'));
    const url = URL.createObjectURL(blob);
    return { extensao: 'png', base64: await lerBase64(blob), url, img: await carregarImagem(url), proporcao: canvas.width / canvas.height };
  } finally {
    URL.revokeObjectURL(original);
  }
}

// Ícone quadrado (aba do navegador e atalho do iPhone): a logo no meio, sobre a cor da barra.
// `corDaLogo` pinta a logo inteira (modo "cor do texto"); null mantém as cores dela.
export async function gerarIcone(img: HTMLImageElement, proporcao: number, tamanho: number, fundo: string, corDaLogo: string | null): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = tamanho;
  const contexto = canvas.getContext('2d');
  if (!contexto) throw new Error('Não foi possível gerar o ícone.');
  contexto.fillStyle = fundo;
  contexto.fillRect(0, 0, tamanho, tamanho);
  const caixa = tamanho * 0.72;
  const w = proporcao >= 1 ? caixa : caixa * proporcao;
  const h = proporcao >= 1 ? caixa / proporcao : caixa;
  const desenho = document.createElement('canvas');
  desenho.width = Math.round(w);
  desenho.height = Math.round(h);
  const d = desenho.getContext('2d')!;
  d.imageSmoothingQuality = 'high';
  d.drawImage(img, 0, 0, desenho.width, desenho.height);
  if (corDaLogo) {
    d.globalCompositeOperation = 'source-in';
    d.fillStyle = corDaLogo;
    d.fillRect(0, 0, desenho.width, desenho.height);
  }
  contexto.drawImage(desenho, (tamanho - desenho.width) / 2, (tamanho - desenho.height) / 2);
  const blob = await new Promise<Blob>((ok, erro) => canvas.toBlob((b) => (b ? ok(b) : erro(new Error('Não foi possível gerar o ícone.'))), 'image/png'));
  return paraBase64(blob);
}
