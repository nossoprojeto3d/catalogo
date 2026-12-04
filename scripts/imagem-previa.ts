import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { contraste, misturar, textoSobre, type Marca } from '../src/lib/marca';

// Imagem da prévia do link (WhatsApp, Instagram...) das lojas, montada no build a partir da
// Identidade (opção B de 04/12/2026): logo no centro, fundo na cor da barra e uma faixa na cor
// de destaque embaixo. Toda loja ganha a sua sozinha; muda quando logo ou cores mudam.
// A Nosso Projeto (/catalogo/) continua com a og-image.jpg feita à mão.
export const LARGURA = 1200;
export const ALTURA = 630;
const FAIXA = 40;
const CAIXA_LOGO = { largura: 820, altura: 380 };

// Faixa que some no fundo (destaque igual à barra) ganha um tom mais escuro ou mais claro.
export function corDaFaixa(m: Pick<Marca, 'corBarra' | 'corDestaque'>) {
  if (contraste(m.corDestaque, m.corBarra) >= 1.3) return m.corDestaque;
  return misturar(m.corDestaque, textoSobre(m.corBarra), 0.35);
}

export async function gerarImagemDaPrevia(m: Marca, pastaPublica = 'public'): Promise<{ arquivo: string; imagem: Buffer } | null> {
  const caminho = join(pastaPublica, m.logo);
  if (!existsSync(caminho)) return null;
  const original = readFileSync(caminho);

  let logo = await sharp(original, { density: 300 })
    .resize(CAIXA_LOGO.largura, CAIXA_LOGO.altura, { fit: 'inside' })
    .ensureAlpha()
    .png()
    .toBuffer();
  // Logo "pintada na cor do texto da barra", como no topo do site: só a silhueta conta.
  if (m.logoCores === 'texto') {
    const { width, height } = await sharp(logo).metadata();
    const alfa = await sharp(logo).extractChannel('alpha').raw().toBuffer();
    logo = await sharp({ create: { width: width!, height: height!, channels: 3, background: textoSobre(m.corBarra) } })
      .joinChannel(alfa, { raw: { width: width!, height: height!, channels: 1 } })
      .png()
      .toBuffer();
  }
  const { width = 0, height = 0 } = await sharp(logo).metadata();

  const imagem = await sharp({ create: { width: LARGURA, height: ALTURA, channels: 3, background: m.corBarra } })
    .composite([
      { input: logo, left: Math.round((LARGURA - width) / 2), top: Math.round((ALTURA - FAIXA - height) / 2) },
      { input: { create: { width: LARGURA, height: FAIXA, channels: 3, background: corDaFaixa(m) } }, left: 0, top: ALTURA - FAIXA },
    ])
    .flatten({ background: m.corBarra })
    .jpeg({ quality: 88, mozjpeg: true })
    .toBuffer();

  // Nome muda com a marca: o WhatsApp guarda a prévia pelo endereço da imagem.
  const versao = createHash('sha1').update(JSON.stringify(m)).update(original).digest('hex').slice(0, 10);
  return { arquivo: `previa-${versao}.jpg`, imagem };
}
