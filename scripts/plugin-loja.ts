import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { env } from 'node:process';
import type { Plugin } from 'vite';
import { arquivoDeLojaBloqueada, lojaBloqueada, type ArquivoCatalogo } from '../src/lib/catalogo';
import { completarMarca, type Marca } from '../src/lib/marca';
import { gerarImagemDaPrevia } from './imagem-previa';

// O mesmo código monta o site de cada loja. O HTML sai com o nome, o endereço e o
// WhatsApp da loja que está sendo montada (lidos do public/catalogo.json dela).
const NOME_ORIGINAL = 'Nosso Projeto 3D';
const SITE_ORIGINAL = 'https://nossoprojeto3d.com.br/catalogo/';
const ZAP_ORIGINAL = '(62) 99315-2843';
// Descrições do index.html que falam de impressão 3D: em outra loja viram texto neutro.
const DESCRICAO_ORIGINAL = 'Catálogo digital Nosso Projeto 3D. Peças impressas em 3D: escolha, veja o preço e peça direto pelo WhatsApp.';
const DESCRICAO_OG_ORIGINAL = 'Peças impressas em 3D. Escolha, veja o preço e peça direto pelo WhatsApp.';

const OG_ORIGINAL = `${SITE_ORIGINAL}og-image.jpg`;

// Loja que não é a Nosso Projeto: montada pela rotina do repositório dela, com VITE_LOJA.
export const ehOutraLoja = () => Boolean(env.VITE_LOJA) && env.VITE_LOJA !== 'catalogo';

const escapar = (texto: string) =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 5562993152843 -> (62) 99315-2843. Loja ainda sem número: fica vazio (nunca o da Nosso Projeto).
export function zapLegivel(numero: string) {
  const d = numero.replace(/\D/g, '').replace(/^55/, '');
  if (d.length < 10) return '';
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  return `(${ddd}) ${resto.slice(0, resto.length - 4)}-${resto.slice(-4)}`;
}

export function trocarLoja(html: string, { nome, site, whatsapp }: { nome: string; site: string; whatsapp: string }) {
  if (site !== SITE_ORIGINAL) {
    html = html
      .replaceAll(DESCRICAO_ORIGINAL, `Catálogo digital ${NOME_ORIGINAL}: escolha, veja o preço e peça direto pelo WhatsApp.`)
      .replaceAll(DESCRICAO_OG_ORIGINAL, 'Escolha, veja o preço e peça direto pelo WhatsApp.')
      // A medição (Google Analytics e aviso de cookies) é da Nosso Projeto: as outras lojas não carregam.
      .replace(/\s*<script src="\/medicao\.js"[^>]*><\/script>/g, '');
  }
  return html
    .replaceAll(NOME_ORIGINAL, escapar(nome))
    .replaceAll(SITE_ORIGINAL, site)
    .replaceAll(ZAP_ORIGINAL, zapLegivel(whatsapp));
}

// Prévia do link e cara da aba com a Identidade da loja (o robô do WhatsApp não roda o site,
// então o que o aplicarMarca troca no navegador precisa já sair no HTML).
export function trocarMarcaNoHtml(html: string, { marca, caminho, site, previa }: { marca: Marca; caminho: string; site: string; previa?: string }) {
  const icone = (arquivo: string) => escapar(`${caminho}${arquivo}`);
  html = html
    .replace(/(<meta name="theme-color" content=")[^"]*"/, `$1${marca.corBarra}"`)
    .replace(/(<link rel="icon"[^>]*href=")[^"]*"/, `$1${icone(marca.favicon)}"`)
    .replace(/(<link rel="apple-touch-icon"[^>]*href=")[^"]*"/, `$1${icone(marca.icone)}"`);
  return previa ? html.replaceAll(OG_ORIGINAL, escapar(`${site}${previa}`)) : html;
}

export function pluginLoja(caminho: string): Plugin {
  let saida = 'dist';
  let previa: { arquivo: string; imagem: Buffer } | null = null;
  const lerArquivo = (): ArquivoCatalogo => JSON.parse(readFileSync('public/catalogo.json', 'utf8'));
  return {
    name: 'np3d-loja',
    configResolved(config) { saida = config.build.outDir; },
    async buildStart() {
      previa = ehOutraLoja() ? await gerarImagemDaPrevia(completarMarca(lerArquivo().marca)) : null;
    },
    generateBundle() {
      if (previa) this.emitFile({ type: 'asset', fileName: previa.arquivo, source: previa.imagem });
    },
    // Loja bloqueada: o catalogo.json publicado sai sem produtos (o original fica no repositório).
    closeBundle() {
      const arquivo: ArquivoCatalogo = JSON.parse(readFileSync('public/catalogo.json', 'utf8'));
      if (lojaBloqueada(arquivo)) writeFileSync(join(saida, 'catalogo.json'), JSON.stringify(arquivoDeLojaBloqueada(arquivo)));
    },
    transformIndexHtml(html) {
      const arquivo = lerArquivo();
      const marca = completarMarca(arquivo.marca);
      const site = env.URL_DO_SITE || `https://nossoprojeto3d.com.br${caminho}`;
      if (ehOutraLoja()) html = trocarMarcaNoHtml(html, { marca, caminho, site, previa: previa?.arquivo });
      return trocarLoja(html, { nome: marca.nome, site, whatsapp: String(arquivo.loja?.whatsapp ?? '5562993152843') });
    },
  };
}
