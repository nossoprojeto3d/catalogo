import type { ArquivoCatalogo } from '../lib/catalogo';
import { completarLoja, CORES_DE_FUNDO, type Aviso, type Banner, type FormaBanner, type Loja } from '../lib/loja';

// Regras dos banners e da loja no painel, sem tela nem internet: dá para testar sozinhas.

export const PASTA_BANNERS = 'banners';

// Só apaga do site a arte que foi enviada para um banner; foto de peça usada como imagem fica.
export const imagemPropria = (caminho: string) => caminho.startsWith(`${PASTA_BANNERS}/`);

// Nome novo a cada envio: o celular de quem já abriu o site não fica com a arte antiga guardada.
export const caminhoDaArte = (id: string) => `${PASTA_BANNERS}/${id}-${Date.now().toString(36)}.jpg`;

export function bannerVazio(id: string): Banner {
  return { id, ativo: true, titulo: '', texto: '', botao: 'Ver peças', destino: '', fundo: CORES_DE_FUNDO[0].cor, imagem: '', forma: 'arco', tema: '', identidade: '' };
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

export type ErrosDoBanner = Partial<Record<'titulo' | 'botao' | 'destino' | 'imagem', string>>;

export function errosDoBanner(b: Pick<Banner, 'titulo' | 'botao' | 'destino'>, temImagem: boolean): ErrosDoBanner {
  const erros: ErrosDoBanner = {};
  if (!b.titulo.trim()) erros.titulo = 'Escreva o título.';
  else if (b.titulo.trim().length > 40) erros.titulo = 'Título com até 40 letras, para caber no celular.';
  if (!b.botao.trim()) erros.botao = 'Escreva o texto do botão.';
  else if (b.botao.trim().length > 24) erros.botao = 'Botão com até 24 letras.';
  if (!b.destino) erros.destino = 'Escolha para onde o banner leva.';
  if (!temImagem) erros.imagem = 'Envie a imagem do banner.';
  return erros;
}

export function descreverBanner(antes: Banner | null, depois: Banner, quem: string): string {
  if (!antes) return `Criar o banner "${depois.titulo}" pelo painel (${quem})`;
  if (antes.ativo !== depois.ativo && JSON.stringify({ ...antes, ativo: 0 }) === JSON.stringify({ ...depois, ativo: 0 })) {
    return `${depois.ativo ? 'Ligar' : 'Pausar'} o banner "${depois.titulo}" pelo painel (${quem})`;
  }
  return `Alterar o banner "${depois.titulo}" pelo painel (${quem})`;
}

/* ---------- prompt da arte ---------- */

export const IDENTIDADES = [
  'Ilustração 3D fofa, com volumes macios e luz suave',
  'Fotografia de estúdio, realista, com profundidade de campo',
  'Flat minimalista, formas simples e poucas cores',
  'Aquarela delicada, com textura de papel',
  'Papel recortado em camadas, com sombras suaves',
];

const ENQUADRAMENTO: Record<FormaBanner, string> = {
  arco: `- A imagem aparece recortada num arco (janela com o topo redondo), mais
  estreita que a foto: deixe o assunto principal no centro, inteiro, ocupando
  cerca de 60% da largura, com folga em cima e nas laterais.`,
  cartao: `- A imagem aparece num cartão com cantos arredondados, um pouco recortado
  nas bordas: deixe o assunto principal no centro, inteiro, com folga em volta.`,
  inteira: `- A imagem ocupa a metade direita do banner, e o terço esquerdo dela some
  num degradê para a cor de fundo: deixe esse lado calmo, sem nada importante.
- Assunto principal no centro da imagem, inteiro (no celular as laterais
  são cortadas).`,
};

export function nomeDaCor(cor: string): string {
  const conhecida = CORES_DE_FUNDO.find((c) => c.cor.toLowerCase() === cor.toLowerCase());
  return conhecida ? `${conhecida.nome.toLowerCase()} (${cor})` : cor;
}

export type PedidoDoPrompt = { tema: string; identidade: string; fundo: string; forma: FormaBanner; titulo: string };

// Texto do botão "Copiar prompt" do banner. A arte não leva texto: título e botão vêm do painel.
export function promptDoBanner({ tema, identidade, fundo, forma, titulo }: PedidoDoPrompt): string {
  const linhas = [
    `Crie uma imagem para um banner do site de uma loja de peças impressas em 3D
(decoração, presentes e brindes). A loja se chama Nosso Projeto 3D.`,
    '',
    `Tema: ${tema.trim() || titulo.trim() || 'escolha um tema alegre para a vitrine da loja'}.`,
    identidade.trim() ? `Identidade visual: ${identidade.trim()}.` : '',
    `Cor de fundo do banner: ${nomeDaCor(fundo)}. Use cores que combinem com ela e
deixe a imagem com bom contraste sobre esse fundo.`,
    '',
    `Se eu anexar a foto de uma peça, ela é o destaque da imagem: mantenha a peça
idêntica (formato, cores, proporções e detalhes). Você pode mudar só o cenário,
a luz e o enquadramento. Não invente peças que não existem.`,
    '',
    'Entrega:',
    '- Uma imagem de 1200 x 900 pixels, paisagem, proporção 4:3, em JPEG.',
    '',
    'Enquadramento:',
    ENQUADRAMENTO[forma],
    '- Nada importante encostado nas bordas.',
    '',
    'Não coloque:',
    `- Nenhum texto, letra, número, logotipo, marca d'água, selo, moldura ou borda.
  O título e o botão do banner são colocados pelo site, por cima.`,
    '- Pessoas com rosto em destaque, mãos ou marcas de outras empresas.',
    '',
    'Antes de entregar, confira: 1200 x 900 px, nenhum texto na imagem, assunto principal inteiro e no centro.',
  ];
  return linhas.filter((l, i, todas) => !(l === '' && todas[i - 1] === '')).join('\n').replace(/\n{3,}/g, '\n\n');
}

/* ---------- loja ---------- */

export const aplicarLoja = (arquivo: ArquivoCatalogo, loja: Loja): ArquivoCatalogo => ({ ...arquivo, loja });
export const mesmaLoja = (a: ArquivoCatalogo, b: ArquivoCatalogo) => JSON.stringify(completarLoja(a.loja)) === JSON.stringify(completarLoja(b.loja));

export function avisoVazio(id: string, categoria = ''): Aviso {
  return { id, ativo: true, categoria, etiqueta: '', titulo: 'Monte o seu kit', minimo: 3, desconto: 10, fundo: CORES_DE_FUNDO[0].cor };
}

export type ErrosDaLoja = { whatsapp?: string; instagram?: string; combos?: string; avisos: Record<number, string> };

export function errosDaLoja(l: Loja): ErrosDaLoja {
  const erros: ErrosDaLoja = { avisos: {} };
  const numero = l.whatsapp.replace(/\D/g, '');
  if (!/^55\d{10,11}$/.test(numero)) erros.whatsapp = 'Use 55 + DDD + número, como 5562993152843.';
  if (!/^[a-z0-9._]{1,30}$/i.test(l.instagram.replace(/^@/, ''))) erros.instagram = 'Escreva só o @ da conta, como nossoprojeto3d.';
  const quantidades = l.combos.map((c) => c.quantidade);
  if (!l.combos.length) erros.combos = 'Deixe pelo menos um combo.';
  else if (quantidades.some((q) => !Number.isInteger(q) || q < 2 || q > 999)) erros.combos = 'Quantidade do combo entre 2 e 999.';
  else if (new Set(quantidades).size !== quantidades.length) erros.combos = 'Dois combos com a mesma quantidade.';
  else if (l.combos.some((c) => c.desconto < 0 || c.desconto > 90)) erros.combos = 'Desconto entre 0 e 90%.';
  l.avisos.forEach((a, i) => {
    if (!a.categoria) erros.avisos[i] = 'Escolha a categoria do aviso.';
    else if (!a.titulo.trim()) erros.avisos[i] = 'Escreva o título do aviso.';
    else if (!(a.minimo >= 2)) erros.avisos[i] = 'Mínimo de 2 peças.';
    else if (!(a.desconto > 0 && a.desconto <= 90)) erros.avisos[i] = 'Desconto entre 1 e 90%.';
  });
  return erros;
}

export const lojaSemErros = (e: ErrosDaLoja) => !e.whatsapp && !e.instagram && !e.combos && !Object.keys(e.avisos).length;
