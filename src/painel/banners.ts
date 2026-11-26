import type { ArquivoCatalogo } from '../lib/catalogo';
import { BANNER, completarLoja, nomeDoDestino, type Banner, type Loja, type TelaBanner } from '../lib/loja';

// Regras dos banners e da loja no painel, sem tela nem internet: dá para testar sozinhas.

export const PASTA_BANNERS = 'banners';

// Só apaga do site a arte que foi enviada para um banner; foto de peça usada como imagem fica.
export const imagemPropria = (caminho: string) => caminho.startsWith(`${PASTA_BANNERS}/`);

// Nome novo a cada envio: o celular de quem já abriu o site não fica com a arte antiga guardada.
export const caminhoDaArte = (id: string, tela: TelaBanner, versao = Date.now().toString(36)) =>
  `${PASTA_BANNERS}/${id}-${tela === 'celular' ? 'cel' : 'pc'}-${versao}.jpg`;

export function bannerVazio(id: string): Banner {
  return { id, ativo: true, destino: '', imagem: '', imagemCelular: '', observacoes: '' };
}

export function aplicarBanner(arquivo: ArquivoCatalogo, banner: Banner): ArquivoCatalogo {
  const banners = arquivo.banners ?? [];
  const existe = banners.some((b) => b.id === banner.id);
  return { ...arquivo, banners: existe ? banners.map((b) => (b.id === banner.id ? banner : b)) : [...banners, banner] };
}

export function removerBanner(arquivo: ArquivoCatalogo, id: string): ArquivoCatalogo {
  return { ...arquivo, banners: (arquivo.banners ?? []).filter((b) => b.id !== id) };
}

// Troca de lugar com o vizinho (-1 sobe, 1 desce). A ordem da lista é a do carrossel.
export function moverBanner(arquivo: ArquivoCatalogo, id: string, direcao: -1 | 1): ArquivoCatalogo {
  const banners = [...(arquivo.banners ?? [])];
  const i = banners.findIndex((b) => b.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= banners.length) return arquivo;
  [banners[i], banners[j]] = [banners[j], banners[i]];
  return { ...arquivo, banners };
}

export const mesmoBanner = (a: Banner | undefined, b: Banner | undefined) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export type ErrosDoBanner = Partial<Record<'destino' | 'computador' | 'celular', string>>;

export function errosDoBanner(b: Pick<Banner, 'destino'>, tem: Record<TelaBanner, boolean>): ErrosDoBanner {
  const erros: ErrosDoBanner = {};
  if (!tem.computador) erros.computador = 'Envie a imagem do computador.';
  if (!tem.celular) erros.celular = 'Envie a imagem do celular.';
  if (!b.destino) erros.destino = 'Escolha para onde o banner leva.';
  return erros;
}

export function descreverBanner(antes: Banner | null, depois: Banner, quem: string): string {
  const nome = nomeDoDestino(depois.destino) || 'sem destino';
  if (!antes) return `Criar banner para ${nome} pelo painel (${quem})`;
  if (antes.ativo !== depois.ativo && antes.imagem === depois.imagem && antes.imagemCelular === depois.imagemCelular && antes.destino === depois.destino) {
    return `${depois.ativo ? 'Ligar' : 'Pausar'} o banner de ${nome} pelo painel (${quem})`;
  }
  return `Alterar o banner de ${nome} pelo painel (${quem})`;
}

/* ---------- prompt da imagem ---------- */

const pc = BANNER.computador;
const cel = BANNER.celular;
const lateral = (pc.largura - pc.faixaSegura) / 2;

// Texto do botão "Copiar prompt": as duas imagens, com medidas e qualidade que o site precisa,
// mais o que a pessoa escreveu.
export function promptDoBanner(observacoes: string): string {
  const pedido = observacoes.trim() || '(escreva aqui o tema, os textos exatos e a peça que quer mostrar)';
  return `Crie duas imagens de um mesmo banner para o site de uma loja de peças impressas em 3D
(decoração, presentes e brindes): uma para computador e outra para celular, com o mesmo
tema, as mesmas cores e os mesmos textos.

O que eu quero no banner:
${pedido}

Imagem 1, computador:
- Exatamente ${pc.largura} x ${pc.altura} pixels (faixa larga e baixa), JPEG de alta qualidade.
- Em telas menores as laterais são cortadas. Deixe textos, botão e produtos dentro da faixa
  central de ${pc.faixaSegura} pixels de largura (${lateral} pixels livres em cada lateral);
  nas laterais, só o fundo continuando.
- Textos à esquerda e a peça à direita, com folga em cima e embaixo.

Imagem 2, celular:
- Exatamente ${cel.largura} x ${cel.altura} pixels, JPEG de alta qualidade. Aparece inteira.
- Pouco texto e letras grandes: título com pelo menos 60 pixels de altura, um botão e,
  se couber, nenhuma frase extra. A peça ao lado do texto.

As duas:
- Nítidas, sem borrão, sem serrilhado e sem marca d'água.
- Textos em português do Brasil, com acentos corretos. Confira letra por letra.
- Escreva só os textos que eu pedi. Não invente frases, preços nem promoções.
- Bom contraste entre o texto e o fundo.

Se eu anexar a foto de uma peça, ela é o destaque: mantenha a peça idêntica
(formato, cores, proporções e detalhes). Mude só o cenário, a luz e o enquadramento.

Se eu não disser o estilo, use a identidade da loja: verde-limão (#C6F432),
verde escuro (#17492F), grafite e branco, títulos em fonte larga e pesada.

Antes de entregar, confira: ${pc.largura} x ${pc.altura} px e ${cel.largura} x ${cel.altura} px, textos corretos e
legíveis, nada importante nas laterais da imagem do computador.`;
}

/* ---------- loja ---------- */

export const aplicarLoja = (arquivo: ArquivoCatalogo, loja: Loja): ArquivoCatalogo => ({ ...arquivo, loja });
export const mesmaLoja = (a: ArquivoCatalogo, b: ArquivoCatalogo) => JSON.stringify(completarLoja(a.loja)) === JSON.stringify(completarLoja(b.loja));


export type ErrosDaLoja = { whatsapp?: string; instagram?: string; combos?: string };

export function errosDaLoja(l: Loja): ErrosDaLoja {
  const erros: ErrosDaLoja = {};
  const numero = l.whatsapp.replace(/\D/g, '');
  if (!/^55\d{10,11}$/.test(numero)) erros.whatsapp = 'Use 55 + DDD + número, como 5562993152843.';
  if (!/^[a-z0-9._]{1,30}$/i.test(l.instagram.replace(/^@/, ''))) erros.instagram = 'Escreva só o @ da conta, como nossoprojeto3d.';
  const quantidades = l.combos.map((c) => c.quantidade);
  if (!l.combos.length) erros.combos = 'Deixe pelo menos um combo.';
  else if (quantidades.some((q) => !Number.isInteger(q) || q < 2 || q > 999)) erros.combos = 'Quantidade do combo entre 2 e 999.';
  else if (new Set(quantidades).size !== quantidades.length) erros.combos = 'Dois combos com a mesma quantidade.';
  else if (l.combos.some((c) => c.desconto < 0 || c.desconto > 90)) erros.combos = 'Desconto entre 0 e 90%.';
  return erros;
}

export const lojaSemErros = (e: ErrosDaLoja) => !e.whatsapp && !e.instagram && !e.combos;
