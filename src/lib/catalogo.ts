import { definirLoja, ehCategoriaDeBrindes, type Banner, type Loja } from './loja';
import { aplicarMarca, type Marca } from './marca';
import { paraNumero, precoUnitario } from './preco';

export type Produto = {
  nome: string;
  codigo: string;
  descricao: string;
  preco: string;
  foto: string;
  cores: string[];
  // Preço fechado por quantidade (coluna Combos): { 10: 119, 20: 220 }
  combos: Record<number, number>;
  maisVendido: number | null;
  esgotado: boolean;
  categoria: string;
  // Mesmo produto em tamanhos/versões que só mudam o preço. Com versões,
  // `preco` guarda o menor deles (para o card e a ordenação).
  versoes?: Versao[];
};

export type Versao = { nome: string; preco: string };

// A versão escolhida vira o preço do produto: o resto das regras de preço não
// muda. O resultado já não tem versões, então mostra o preço exato.
export function naVersao(p: Produto, versao: string): Produto {
  const v = p.versoes?.find((x) => x.nome === versao);
  if (!v) return p;
  const { versoes: _v, ...resto } = p;
  return { ...resto, preco: v.preco };
}

export const temVersoes = (p: Produto) => (p.versoes?.length ?? 0) > 0;

export type Categoria = { nome: string; produtos: Produto[] };

// Interpretador de CSV que aceita vírgulas e quebras de linha dentro de aspas.
export function interpretarCSV(texto: string): string[][] {
  const linhas: string[][] = [];
  let linha: string[] = [];
  let campo = '';
  let emAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    const prox = texto[i + 1];
    if (emAspas) {
      if (c === '"' && prox === '"') { campo += '"'; i++; }
      else if (c === '"') emAspas = false;
      else campo += c;
    } else if (c === '"') emAspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && prox === '\n') continue;
      linha.push(campo); linhas.push(linha); linha = []; campo = '';
    } else campo += c;
  }
  if (campo.length > 0 || linha.length > 0) { linha.push(campo); linhas.push(linha); }
  return linhas.filter((l) => l.some((v) => v.trim() !== ''));
}

// Coluna Combos: "10=119,00; 20=220,00". O que não seguir o formato é ignorado.
export function lerCombos(texto: string): Record<number, number> {
  const combos: Record<number, number> = {};
  for (const [, quantidade, valor] of texto.matchAll(/(\d+)\s*[=:]\s*([\d.,]+)/g)) {
    const preco = paraNumero(valor);
    if (preco > 0) combos[Number(quantidade)] = preco;
  }
  return combos;
}

// Uma aba vira uma categoria. As colunas são achadas pelo nome do
// cabeçalho, então a ordem delas na planilha não importa.
export function montarCategoria(nomeAba: string, linhas: string[][]): Categoria {
  const cab = (linhas[0] ?? []).map((c) => c.trim().toLowerCase());
  const col = (nome: string) => cab.indexOf(nome);
  const ler = (linha: string[], nome: string) => (linha[col(nome)] ?? '').trim();

  const produtos: Produto[] = [];
  for (const linha of linhas.slice(1)) {
    const nome = ler(linha, 'produto');
    if (!nome) continue;
    const maisVendidoTexto = ler(linha, 'maisvendido');
    let maisVendido: number | null = null;
    if (maisVendidoTexto) {
      const n = Number(maisVendidoTexto.replace(',', '.'));
      maisVendido = Number.isNaN(n) ? 999 : n;
    }
    const coresTexto = ler(linha, 'cores');
    // O site não tem mais promoção: na importação, vale o preço que o cliente já pagava.
    const promocao = paraNumero(ler(linha, 'precopromocional'));
    const normal = paraNumero(ler(linha, 'preco'));
    const preco = promocao > 0 && (normal <= 0 || promocao < normal) ? ler(linha, 'precopromocional') : ler(linha, 'preco');
    produtos.push({
      nome,
      codigo: ler(linha, 'codigo'),
      descricao: ler(linha, 'descricao'),
      preco,
      foto: ler(linha, 'foto'),
      cores: coresTexto ? coresTexto.split(',').map((c) => c.trim()).filter(Boolean) : [],
      combos: lerCombos(ler(linha, 'combos')),
      maisVendido,
      esgotado: !!ler(linha, 'esgotado'),
      categoria: nomeAba,
    });
  }
  return { nome: nomeAba, produtos: ordenarProdutos(produtos) };
}

// Ordem alfabética, com esgotados sempre por último.
export function ordenarProdutos(produtos: Produto[]): Produto[] {
  return [...produtos]
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }))
    .sort((a, b) => Number(a.esgotado) - Number(b.esgotado));
}

export type Ordem = 'pedidos' | 'menor' | 'maior' | 'nome';

// Ordem escolhida pelo cliente, com esgotados sempre por último.
export function ordenarPor(produtos: Produto[], ordem: Ordem): Produto[] {
  const base = ordenarProdutos(produtos);
  const comparar: Record<Ordem, ((a: Produto, b: Produto) => number) | null> = {
    nome: null,
    pedidos: (a, b) => (a.maisVendido ?? Infinity) - (b.maisVendido ?? Infinity),
    menor: (a, b) => precoUnitario(a) - precoUnitario(b),
    maior: (a, b) => precoUnitario(b) - precoUnitario(a),
  };
  const regra = comparar[ordem];
  const ordenados = regra ? [...base].sort((a, b) => (a.maisVendido === b.maisVendido && ordem === 'pedidos' ? 0 : regra(a, b))) : base;
  return ordenados.sort((a, b) => Number(a.esgotado) - Number(b.esgotado));
}

export function ordenarCategorias(categorias: Categoria[]): Categoria[] {
  return categorias
    .filter((c) => c.produtos.length > 0)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));
}

// Categorias de quem compra para si: os brindes têm página própria.
export function categoriasDeVarejo(categorias: Categoria[]): Categoria[] {
  return categorias.filter((c) => !ehCategoriaDeBrindes(c.nome));
}

// "Os queridinhos": coluna MaisVendido. Número define a posição; texto
// qualquer marca o produto e manda pro fim. Esgotado não entra na vitrine.
export function queridinhos(categorias: Categoria[]): Produto[] {
  return categorias
    .flatMap((c) => c.produtos)
    .filter((p) => p.maisVendido !== null && !p.esgotado)
    .sort((a, b) => (a.maisVendido ?? 0) - (b.maisVendido ?? 0));
}

// Código identifica melhor; sem código, categoria + nome.
export function chaveProduto(p: Produto): string {
  return p.codigo ? `codigo:${p.codigo}` : `nome:${p.categoria}::${p.nome}`;
}

export function normalizar(texto: string): string {
  return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function buscar(categorias: Categoria[], termo: string): Produto[] {
  const t = normalizar(termo);
  if (!t) return [];
  const partes = t.split(/\s+/);
  return ordenarProdutos(
    categorias.flatMap((c) => c.produtos).filter((p) => {
      const alvo = normalizar(`${p.nome} ${p.codigo} ${p.descricao} ${p.categoria}`);
      return partes.every((parte) => alvo.includes(parte));
    }),
  );
}

/* ---------- Arquivo do catálogo (public/catalogo.json, editado pelo painel) ---------- */

export type Peca = Omit<Produto, 'categoria'>;
// `bloqueio`: gravado pelo administrador (função catalogo-lojas) quando a loja é bloqueada.
export type ArquivoCatalogo = { categorias: { nome: string; produtos: Peca[] }[]; banners?: Banner[]; loja?: Partial<Loja>; marca?: Partial<Marca>; bloqueio?: { ativo?: boolean } };
export const lojaBloqueada = (arquivo: Pick<ArquivoCatalogo, 'bloqueio'>) => arquivo.bloqueio?.ativo === true;

// O que o site de uma loja bloqueada publica: só a marca, sem produtos nem banners. Os dados
// continuam no repositório da loja e voltam ao desbloquear.
export const arquivoDeLojaBloqueada = (arquivo: ArquivoCatalogo): ArquivoCatalogo => ({ categorias: [], banners: [], marca: arquivo.marca, bloqueio: { ativo: true } });
export type CatalogoCarregado = { categorias: Categoria[]; banners: Banner[]; bloqueada?: boolean };

export function categoriasDoArquivo(arquivo: ArquivoCatalogo): Categoria[] {
  return ordenarCategorias(arquivo.categorias.map((c) => ({
    nome: c.nome,
    produtos: ordenarProdutos(c.produtos.map((p) => ({ ...p, categoria: c.nome }))),
  })));
}

// Demonstração salva antes dos banners por parâmetros (sem `modelo`): os banners voltam aos
// do arquivo, senão somem ou aparecem errados. O resto do que foi salvo continua valendo.
export function atualizarDemo(salvo: ArquivoCatalogo, original: ArquivoCatalogo): ArquivoCatalogo {
  const antigos = (salvo.banners ?? []).some((b) => !(b as Partial<Banner>).modelo);
  return antigos ? { ...salvo, banners: original.banners } : salvo;
}

// Uma tentativa extra antes de desistir: falha passageira de rede é
// comum no celular e não deve levar à tela de manutenção.
// A loja (WhatsApp, combos, avisos) passa a valer antes de as categorias chegarem na tela.
export async function carregarCatalogo(tentativas = 2): Promise<CatalogoCarregado> {
  try {
    // Demonstração local: o que foi salvo no painel de demonstração vale no lugar do arquivo.
    const demo = import.meta.env.VITE_DEMO ? localStorage.getItem('np3d_demo_catalogo') : null;
    const resposta = await fetch(`${import.meta.env.BASE_URL}catalogo.json?v=${Date.now()}`, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(`Não foi possível ler o catálogo: ${resposta.status}.`);
    let arquivo: ArquivoCatalogo = await resposta.json();
    if (demo) arquivo = atualizarDemo(JSON.parse(demo), arquivo);
    definirLoja(arquivo.loja);
    if (typeof document !== 'undefined') aplicarMarca(arquivo.marca);
    return { categorias: categoriasDoArquivo(arquivo), banners: arquivo.banners ?? [], bloqueada: lojaBloqueada(arquivo) };
  } catch (erro) {
    if (tentativas <= 1) throw erro;
    await new Promise((ok) => setTimeout(ok, 1500));
    return carregarCatalogo(tentativas - 1);
  }
}
