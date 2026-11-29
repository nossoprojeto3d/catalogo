import { readFileSync } from 'node:fs';
import { env } from 'node:process';
import type { Plugin } from 'vite';
import type { ArquivoCatalogo } from '../src/lib/catalogo';
import { completarMarca } from '../src/lib/marca';

// O mesmo código monta o site de cada loja. O HTML sai com o nome, o endereço e o
// WhatsApp da loja que está sendo montada (lidos do public/catalogo.json dela).
const NOME_ORIGINAL = 'Nosso Projeto 3D';
const SITE_ORIGINAL = 'https://nossoprojeto3d.com.br/catalogo/';
const ZAP_ORIGINAL = '(62) 99315-2843';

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
  return html
    .replaceAll(NOME_ORIGINAL, escapar(nome))
    .replaceAll(SITE_ORIGINAL, site)
    .replaceAll(ZAP_ORIGINAL, zapLegivel(whatsapp));
}

export function pluginLoja(caminho: string): Plugin {
  return {
    name: 'np3d-loja',
    transformIndexHtml(html) {
      const arquivo: ArquivoCatalogo = JSON.parse(readFileSync('public/catalogo.json', 'utf8'));
      const site = env.URL_DO_SITE || `https://nossoprojeto3d.com.br${caminho}`;
      return trocarLoja(html, { nome: completarMarca(arquivo.marca).nome, site, whatsapp: String(arquivo.loja?.whatsapp ?? '5562993152843') });
    },
  };
}
