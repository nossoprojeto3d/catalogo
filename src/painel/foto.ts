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

// Banner do início: 2400×1000 (12:5), recortado sem deformar. Um pouco mais pesado que a foto
// de peça, porque ocupa a largura toda da tela.
export const MEDIDA_BANNER = { largura: 2400, altura: 1000, limite: 450 * 1024 };

export async function prepararBanner(img: HTMLImageElement, posX: number, posY: number): Promise<string> {
  const { largura, altura, limite } = MEDIDA_BANNER;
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
