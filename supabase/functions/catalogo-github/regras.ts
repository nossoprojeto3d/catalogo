// O que a função aceita gravar no repositório da loja. O site da loja fica na mesma origem
// do painel central e do financeiro (nossoprojeto3d.com.br), então um HTML ou SVG com código
// gravado por um dono leria a sessão de quem abrisse o link. Só passa o que o painel grava.
const CAMINHO_PERMITIDO =
  /^public\/(catalogo\.json|imagens\/[A-Za-z0-9._-]+\.(jpe?g|png|webp)|marca\/[A-Za-z0-9._-]+\.(svg|png|jpe?g|webp))$/;

// A mesma checagem do painel (src/painel/foto.ts), mais o prefixo de namespace (<x:script>).
const SVG_COM_CODIGO = /<([\w-]+:)?script|\son\w+\s*=|javascript:|<([\w-]+:)?foreignObject|data:text\/html/i;

type Entrada = { path?: unknown; mode?: unknown; type?: unknown; sha?: unknown; content?: unknown };

export function arvorePermitida(corpo: unknown): boolean {
  const tree = (corpo as { tree?: unknown })?.tree;
  if (!Array.isArray(tree) || !tree.length) return false;
  return tree.every((e: Entrada) =>
    typeof e?.path === 'string' && CAMINHO_PERMITIDO.test(e.path) && e.mode === '100644' && e.type === 'blob' &&
    e.content === undefined && (e.sha === null || (typeof e.sha === 'string' && /^[0-9a-f]{40}$/.test(e.sha))));
}

// Arquivo de texto que começa com "<" é SVG/HTML: recusa se tiver código. Imagem binária não é lida.
export function blobPermitido(corpo: unknown): boolean {
  const { content, encoding } = (corpo ?? {}) as { content?: unknown; encoding?: unknown };
  if (typeof content !== 'string') return false;
  let texto: string;
  if (encoding === 'base64') {
    try { texto = atob(content.replace(/\s/g, '')); } catch { return false; }
  } else if (encoding === undefined || encoding === 'utf-8') {
    texto = content;
  } else return false;
  // Tira os zeros do UTF-16 e as marcas de início (BOM) antes de olhar o primeiro caractere.
  texto = texto.replace(/\0/g, '');
  const inicio = texto.replace(/^(\uFEFF|\xEF\xBB\xBF|\xFE\xFF|\xFF\xFE)/, '').trimStart();
  return !inicio.startsWith('<') || !SVG_COM_CODIGO.test(texto);
}
