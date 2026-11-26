import type { ArquivoCatalogo } from '../lib/catalogo';
import { completarMarca, corValida, NOME_MAXIMO, PASTA_MARCA, type Marca } from '../lib/marca';

// Regras da aba Identidade, sem tela nem internet: dá para testar sozinhas.

export const aplicarMarcaNoArquivo = (arquivo: ArquivoCatalogo, marca: Marca): ArquivoCatalogo => ({ ...arquivo, marca });
export const mesmaMarca = (a: Partial<Marca> | undefined, b: Partial<Marca> | undefined) =>
  JSON.stringify(completarMarca(a)) === JSON.stringify(completarMarca(b));

export type ErrosDaMarca = Partial<Record<'nome' | 'corBarra' | 'corDestaque', string>>;

export function errosDaMarca(m: Marca): ErrosDaMarca {
  const erros: ErrosDaMarca = {};
  if (!m.nome.trim()) erros.nome = 'Escreva o nome da loja.';
  else if (m.nome.trim().length > NOME_MAXIMO) erros.nome = `No máximo ${NOME_MAXIMO} letras.`;
  if (!corValida(m.corBarra)) erros.corBarra = 'Use uma cor como #C6F432.';
  if (!corValida(m.corDestaque)) erros.corDestaque = 'Use uma cor como #C6F432.';
  return erros;
}
export const marcaSemErros = (e: ErrosDaMarca) => !e.nome && !e.corBarra && !e.corDestaque;

// Os ícones dependem da logo, do modo dela e da cor da barra.
export const precisaDeIcones = (antes: Marca, depois: Marca, logoNova: boolean) =>
  logoNova || antes.corBarra !== depois.corBarra || antes.logoCores !== depois.logoCores;

// Nome novo a cada envio: quem já abriu o site não fica com o arquivo antigo guardado.
export const caminhoDaMarca = (nome: 'logo' | 'icone' | 'favicon', extensao: string, versao = Date.now().toString(36)) =>
  `${PASTA_MARCA}/${nome}-${versao}.${extensao}`;

// Só apaga do site o que foi enviado pelo painel (a logo e os ícones originais ficam).
export const arquivoDaMarca = (caminho: string) => caminho.startsWith(`${PASTA_MARCA}/`);

// Aceita "c6f432", "#C6F432" ou "#c6f" e devolve "#c6f432"; outra coisa volta como veio.
export function normalizarCor(texto: string): string {
  const t = texto.trim().replace(/^#?/, '#').toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(t)) return `#${[...t.slice(1)].map((c) => c + c).join('')}`;
  return t;
}
