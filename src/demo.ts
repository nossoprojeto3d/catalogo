// Modo de demonstração (npm run dev:demo): o painel aceita qualquer chave e grava no
// navegador em vez do GitHub, e o site lê essas gravações. Só existe com VITE_DEMO=1;
// no build normal este arquivo nem entra.
import fotos from 'virtual:fotos';
import { atualizarDemo } from './lib/catalogo';

const CHAVE_ARQUIVO = 'np3d_demo_catalogo';
const CHAVE_IMAGENS = 'np3d_demo_imagens';
const API = 'https://api.github.com/repos/nossoprojeto3d/catalogo';

const ler = <T,>(chave: string, padrao: T): T => {
  try { return JSON.parse(localStorage.getItem(chave) ?? '') as T; } catch { return padrao; }
};

// Arquivo do catálogo salvo pelo painel de demonstração (texto JSON), ou null.
export const arquivoDemo = () => localStorage.getItem(CHAVE_ARQUIVO);

// Imagem enviada no painel de demonstração (data URL), pelo caminho dentro do site.
export const imagemDemo = (caminho: string) => ler<Record<string, string>>(CHAVE_IMAGENS, {})[caminho] ?? null;

export function limparDemo() {
  localStorage.removeItem(CHAVE_ARQUIVO);
  localStorage.removeItem(CHAVE_IMAGENS);
}

const b64 = (texto: string) => {
  let s = '';
  for (const byte of new TextEncoder().encode(texto)) s += String.fromCharCode(byte);
  return btoa(s);
};
export const tipoDaImagem = (caminho: string) => (caminho.endsWith('.svg') ? 'image/svg+xml' : caminho.endsWith('.png') ? 'image/png' : 'image/jpeg');
const resposta = (dados: unknown, status = 200) => new Response(JSON.stringify(dados), { status, headers: { 'Content-Type': 'application/json' } });

export function instalarGithubFalso() {
  const real = window.fetch.bind(window);
  const blobs = new Map<string, { content: string; encoding: string }>();
  let arvore: { path: string; sha: string | null }[] = [];
  let versao = 0;

  window.fetch = async (url, opcoes = {}) => {
    const endereco = String(url);
    if (!endereco.startsWith(API)) return real(url, opcoes);
    const caminho = endereco.slice(API.length).split('?')[0];
    const metodo = opcoes.method ?? 'GET';
    const corpo = opcoes.body ? JSON.parse(String(opcoes.body)) : null;
    await new Promise((ok) => setTimeout(ok, 250));

    if (caminho === '') return resposta({ permissions: { push: true } });
    if (caminho.startsWith('/git/ref/heads/')) return resposta({ object: { sha: `demo${versao}` } });
    if (caminho === '/contents/public/catalogo.json') {
      const original = await (await real(`${import.meta.env.BASE_URL}catalogo.json`, { cache: 'no-store' })).text();
      const salvo = arquivoDemo();
      const texto = salvo ? JSON.stringify(atualizarDemo(JSON.parse(salvo), JSON.parse(original)), null, 2) : original;
      return resposta({ content: b64(texto) });
    }
    if (caminho === '/contents/public/imagens') return resposta(fotos.filter((nome) => !nome.includes('/')).map((nome) => ({ name: nome })));
    if (caminho.startsWith('/git/commits/') && metodo === 'GET') return resposta({ tree: { sha: 'arvore' } });
    if (caminho === '/git/blobs') {
      const sha = `blob${blobs.size}`;
      blobs.set(sha, corpo);
      return resposta({ sha });
    }
    if (caminho === '/git/trees') {
      arvore = corpo.tree;
      return resposta({ sha: 'arvore-nova' });
    }
    if (caminho === '/git/commits') {
      console.info('[demo] commit:', corpo.message);
      return resposta({ sha: `demo${versao + 1}` });
    }
    if (caminho.startsWith('/git/refs/heads/') && metodo === 'PATCH') {
      const imagens = ler<Record<string, string>>(CHAVE_IMAGENS, {});
      for (const item of arvore) {
        const relativo = item.path.replace(/^public\//, '');
        if (item.path === 'public/catalogo.json' && item.sha) localStorage.setItem(CHAVE_ARQUIVO, blobs.get(item.sha)!.content);
        else if (item.sha) imagens[relativo] = `data:${tipoDaImagem(relativo)};base64,${blobs.get(item.sha)!.content}`;
        else delete imagens[relativo];
      }
      try {
        localStorage.setItem(CHAVE_IMAGENS, JSON.stringify(imagens));
      } catch {
        return resposta({ message: 'Sem espaço no navegador para guardar a imagem da demonstração.' }, 500);
      }
      versao++;
      return resposta({});
    }
    return resposta({ message: `não simulado: ${caminho}` }, 500);
  };
}
