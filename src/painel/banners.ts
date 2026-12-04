import type { ArquivoCatalogo } from '../lib/catalogo';
import { completarMarca } from '../lib/marca';
import { completarLoja, FOTOS_DO_MODELO, nomeDoDestino, type Banner, type Loja } from '../lib/loja';

// Regras dos banners e da loja no painel, sem tela nem internet: dá para testar sozinhas.

export function bannerVazio(id: string): Banner {
  return { id, ativo: true, modelo: 'arco', titulo: '', texto: '', botao: 'Ver peças', destino: '', fundo: '#23261c', fotos: [], varal: false, estrelas: false };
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

export type ErrosDoBanner = Partial<Record<'titulo' | 'botao' | 'destino' | 'fotos' | 'fundo', string>>;

export function errosDoBanner(b: Banner): ErrosDoBanner {
  const erros: ErrosDoBanner = {};
  if (!b.titulo.trim()) erros.titulo = 'Escreva o título.';
  if (!b.botao.trim()) erros.botao = 'Escreva o nome do botão.';
  if (!b.destino) erros.destino = 'Escolha para onde o banner leva.';
  const faltam = FOTOS_DO_MODELO[b.modelo] - b.fotos.filter(Boolean).length;
  if (faltam > 0) erros.fotos = faltam === 1 && FOTOS_DO_MODELO[b.modelo] === 1 ? 'Escolha a foto.' : `Escolha ${faltam === 2 ? 'as duas fotos' : 'a segunda foto'}.`;
  if (!/^#[0-9a-f]{6}$/i.test(b.fundo)) erros.fundo = 'Use uma cor como #17492F.';
  return erros;
}

export const bannerSemErros = (e: ErrosDoBanner) => Object.keys(e).length === 0;

// Só as fotos que o modelo usa vão para o arquivo; textos sem espaço sobrando.
export const limparBanner = (b: Banner): Banner => ({
  ...b,
  titulo: b.titulo.trim(),
  texto: b.texto.trim(),
  botao: b.botao.trim(),
  fotos: b.fotos.filter(Boolean).slice(0, FOTOS_DO_MODELO[b.modelo]),
});

export function descreverBanner(antes: Banner | null, depois: Banner, quem: string): string {
  const nome = nomeDoDestino(depois.destino) || 'sem destino';
  if (!antes) return `Criar banner para ${nome} pelo painel (${quem})`;
  const { ativo: _a, ...restoAntes } = antes;
  const { ativo: _d, ...restoDepois } = depois;
  if (antes.ativo !== depois.ativo && JSON.stringify(restoAntes) === JSON.stringify(restoDepois)) {
    return `${depois.ativo ? 'Ligar' : 'Pausar'} o banner de ${nome} pelo painel (${quem})`;
  }
  return `Alterar o banner de ${nome} pelo painel (${quem})`;
}

/* ---------- loja ---------- */

export const aplicarLoja = (arquivo: ArquivoCatalogo, loja: Loja): ArquivoCatalogo => ({ ...arquivo, loja });
export const mesmaLoja = (a: ArquivoCatalogo, b: ArquivoCatalogo) => JSON.stringify(completarLoja(a.loja)) === JSON.stringify(completarLoja(b.loja));


export type ErrosDaLoja = { whatsapp?: string; instagram?: string; combos?: string; antesDePedir?: string };

export function errosDaLoja(l: Loja): ErrosDaLoja {
  const erros: ErrosDaLoja = {};
  const numero = l.whatsapp.replace(/\D/g, '');
  if (!/^55\d{10,11}$/.test(numero)) erros.whatsapp = 'Use 55 + DDD + número, como 5562993152843.';
  const insta = l.instagram.replace(/^@/, '');
  if (insta && !/^[a-z0-9._]{1,30}$/i.test(insta)) erros.instagram = 'Escreva só o @ da conta, como nossoprojeto3d. Sem Instagram, deixe vazio.';
  const quantidades = l.combos.map((c) => c.quantidade);
  if (!l.combos.length) erros.combos = 'Deixe pelo menos um combo.';
  else if (quantidades.some((q) => !Number.isInteger(q) || q < 2 || q > 999)) erros.combos = 'Quantidade do combo entre 2 e 999.';
  else if (new Set(quantidades).size !== quantidades.length) erros.combos = 'Dois combos com a mesma quantidade.';
  else if (l.combos.some((c) => c.desconto < 0 || c.desconto > 90)) erros.combos = 'Desconto entre 0 e 90%.';
  // Item todo vazio é descartado ao salvar; meio preenchido é erro.
  if (l.antesDePedir.some((i) => !i.titulo.trim() !== !i.texto.trim())) erros.antesDePedir = 'Cada item precisa de título e texto.';
  return erros;
}

export const lojaSemErros = (e: ErrosDaLoja) => !e.whatsapp && !e.instagram && !e.combos && !e.antesDePedir;

// Cores para escolher com um toque na ficha do banner (opção A de 04/12/2026): as duas da
// Identidade e até 4 fundos dos banners que a loja já tem, sem repetir. Vêm do arquivo,
// então aparecem em qualquer aparelho.
export function coresSugeridas(arquivo: ArquivoCatalogo): { marca: { nome: string; cor: string }[]; usadas: string[] } {
  const m = completarMarca(arquivo.marca);
  const marca = m.corBarra === m.corDestaque ? [{ nome: 'Barra e destaque', cor: m.corBarra }] : [{ nome: 'Barra', cor: m.corBarra }, { nome: 'Destaque', cor: m.corDestaque }];
  const vistas = new Set(marca.map((c) => c.cor));
  const usadas: string[] = [];
  for (const b of arquivo.banners ?? []) {
    const cor = String(b.fundo ?? '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(cor) || vistas.has(cor)) continue;
    vistas.add(cor);
    usadas.push(cor);
    if (usadas.length === 4) break;
  }
  return { marca, usadas };
}

// Renomear categorias pela aba Loja (opção B de 04/12/2026). `renomes` = { antigo: novo }.
// Acompanham o nome: as peças (estão dentro da categoria), os banners que levam para ela,
// a categoria de brindes e os avisos de promoção.
export function renomearCategorias(arquivo: ArquivoCatalogo, renomes: Record<string, string>): ArquivoCatalogo {
  const novo = (nome: string) => renomes[nome] ?? nome;
  const destino = (d: string) => {
    if (!d.startsWith('#categoria/')) return d;
    const nome = decodeURIComponent(d.slice('#categoria/'.length));
    return nome in renomes ? `#categoria/${encodeURIComponent(renomes[nome])}` : d;
  };
  const loja = arquivo.loja && {
    ...arquivo.loja,
    ...(arquivo.loja.categoriasBrindes ? { categoriasBrindes: arquivo.loja.categoriasBrindes.map(novo) } : {}),
    ...(arquivo.loja.avisos ? { avisos: arquivo.loja.avisos.map((a) => ({ ...a, categoria: novo(a.categoria) })) } : {}),
  };
  return {
    ...arquivo,
    categorias: arquivo.categorias.map((c) => ({ ...c, nome: novo(c.nome) })),
    ...(arquivo.banners ? { banners: arquivo.banners.map((b) => ({ ...b, destino: destino(b.destino) })) } : {}),
    ...(loja ? { loja } : {}),
  };
}

// Erro de cada nome (mesma ordem de `nomes`): vazio ou repetido (sem diferenciar acento e maiúscula).
export function errosDosNomes(nomes: string[]): (string | undefined)[] {
  const chave = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  return nomes.map((n, i) => {
    if (!n.trim()) return 'Escreva o nome da categoria.';
    if (nomes.some((o, j) => j !== i && chave(o) === chave(n))) return 'Já existe uma categoria com esse nome.';
    return undefined;
  });
}
