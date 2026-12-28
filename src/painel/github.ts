import { normalizar, type ArquivoCatalogo } from '../lib/catalogo';
import { CHAVE_PUBLICA, LOJA, lerSessao, URL_SUPABASE } from './nuvem';
import { ehLocal } from './local';
import { mensagemDaFalha, motivoDaFalha, type Motivo } from './erros';

const API = 'https://api.github.com/repos/nossoprojeto3d/catalogo';
const ARQUIVO = 'public/catalogo.json';
const PASTA_FOTOS = 'public/imagens';

// O site publicado (nossoprojeto3d.com.br ou o domínio próprio de uma loja) grava na main, que publica.
// Máquina local grava na branch teste, que não publica (ver ehLocal).
export const RAMO = ehLocal(location.hostname) ? 'teste' : 'main';

export type TipoDeErro = 'acesso' | 'conflito' | 'rede' | 'servidor';

export class ErroPainel extends Error {
  tipo: TipoDeErro;
  constructor(tipo: TipoDeErro, mensagem: string) {
    super(mensagem);
    this.tipo = tipo;
  }
}

// Quem está usando o painel: só o administrador vê o motivo técnico das falhas (erros.ts).
let admin = false;
export const definirAdmin = (sim: boolean) => { admin = sim; };

// Falha que não é culpa de quem usa: vai para a tela Erros do administrador.
export class FalhaDoServidor extends ErroPainel {
  motivo: Motivo;
  status: number;
  constructor(motivo: Motivo, status = 0) {
    super('servidor', mensagemDaFalha(motivo, status, admin));
    this.motivo = motivo;
    this.status = status;
  }
}

// Erro do próprio código (nunca previsto): vira falha do servidor, para o texto cru não chegar ao dono.
export const comoFalha = (falha: unknown) => {
  if (falha instanceof ErroPainel) return falha;
  console.error(falha);
  return new FalhaDoServidor('inesperado');
};

// Fora da demonstração, o painel não tem chave do GitHub: as chamadas passam pela função
// catalogo-github do Supabase, que guarda a chave e confere se a conta Google está aprovada.
const FUNCAO = `${URL_SUPABASE}/functions/v1/catalogo-github`;

// Falha passageira do servidor (função respondeu 503 "temporario"): a função recusa antes de
// chegar ao GitHub, então repetir é seguro, inclusive na gravação.
async function chamar<T>(caminho: string, opcoes?: { metodo?: string; corpo?: unknown }): Promise<T> {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return await chamarUmaVez<T>(caminho, opcoes);
    } catch (falha) {
      if (!(falha instanceof ErroTemporario) || tentativa === 3) throw falha instanceof ErroTemporario ? falha.erro : falha;
      await new Promise((r) => setTimeout(r, 800 * tentativa));
    }
  }
}

class ErroTemporario extends Error {
  erro = new FalhaDoServidor('temporario', 503);
}

async function chamarUmaVez<T>(caminho: string, opcoes?: { metodo?: string; corpo?: unknown }): Promise<T> {
  const metodo = opcoes?.metodo ?? 'GET';
  let resposta: Response;
  try {
    if (import.meta.env.VITE_DEMO) {
      // A demonstração intercepta o endereço do GitHub e grava no navegador (src/demo.ts).
      resposta = await fetch(`${API}${caminho}`, { method: metodo, body: opcoes?.corpo ? JSON.stringify(opcoes.corpo) : undefined });
    } else {
      const sessao = await lerSessao();
      if (!sessao) throw new ErroPainel('acesso', 'A sua sessão terminou. Entre com o Google de novo.');
      resposta = await fetch(FUNCAO, {
        method: 'POST',
        cache: 'no-store',
        headers: { Authorization: `Bearer ${sessao.access_token}`, apikey: CHAVE_PUBLICA, 'Content-Type': 'application/json' },
        body: JSON.stringify({ loja: LOJA, caminho, metodo, corpo: opcoes?.corpo }),
      });
    }
  } catch (falha) {
    if (falha instanceof ErroPainel) throw falha;
    throw new ErroPainel('rede', 'Sem conexão com a internet. Confira a rede e tente de novo.');
  }
  if (resposta.ok) return resposta.json() as Promise<T>;
  // Código da própria função quando é ela que recusa (ver supabase/functions/catalogo-github).
  const painel: unknown = await resposta.json().then((j) => j?.painel).catch(() => null);
  if (resposta.status === 401) throw new ErroPainel('acesso', 'O seu acesso ao painel foi retirado ou a sessão terminou. Entre de novo.');
  if (resposta.status === 403) {
    if (painel === 'arquivo' || painel === 'caminho') throw new FalhaDoServidor('arquivo', 403);
    if (painel === 'bloqueada') throw new ErroPainel('acesso', 'Esta loja foi bloqueada. Para liberar, fale com a Nosso Projeto 3D.');
    throw new ErroPainel('acesso', 'Esta conta não tem acesso a esta loja.');
  }
  if (painel === 'temporario') throw new ErroTemporario();
  if (resposta.status === 409 || resposta.status === 422) throw new ErroPainel('conflito', 'O catálogo mudou enquanto você salvava. Toque em Salvar de novo.');
  throw new FalhaDoServidor(motivoDaFalha(resposta.status, painel), resposta.status);
}

function deBase64(base64: string) {
  const bytes = Uint8Array.from(atob(base64.replace(/\s/g, '')), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export type Dados = {
  arquivo: ArquivoCatalogo;
  shaCommit: string;
  // Código em minúsculas -> nome real do arquivo da foto.
  fotos: Map<string, string>;
};

export async function lerDados(): Promise<Dados> {
  const ref = await chamar<{ object: { sha: string } }>(`/git/ref/heads/${RAMO}`);
  const shaCommit = ref.object.sha;
  const [conteudo, pasta] = await Promise.all([
    chamar<{ content: string }>(`/contents/${ARQUIVO}?ref=${shaCommit}`),
    chamar<{ name: string }[]>(`/contents/${PASTA_FOTOS}?ref=${shaCommit}`),
  ]);
  const fotos = new Map<string, string>();
  for (const { name } of pasta) {
    if (/\.(jpe?g|png|webp)$/i.test(name)) fotos.set(normalizar(name.replace(/\.[^.]+$/, '')), name);
  }
  return { arquivo: JSON.parse(deBase64(conteudo.content)), shaCommit, fotos };
}

export type Gravacao = {
  shaBase: string;
  arquivo: ArquivoCatalogo;
  mensagem: string;
  fotoNova?: { nome: string; base64: string };
  apagarFotos?: string[];
  // Outros arquivos do site (imagem de banner), com o caminho a partir de public/: 'banners/x.jpg'.
  imagens?: { caminho: string; base64: string }[];
  apagarImagens?: string[];
};

// Tudo entra num commit só, ou não entra nada. Se outra pessoa salvou depois de
// shaBase, o GitHub recusa a última etapa e nada é perdido.
export async function gravar({ shaBase, arquivo, mensagem, fotoNova, apagarFotos = [], imagens = [], apagarImagens = [] }: Gravacao): Promise<string> {
  const base = await chamar<{ tree: { sha: string } }>(`/git/commits/${shaBase}`);
  const criarBlob = (corpo: { content: string; encoding: 'utf-8' | 'base64' }) => chamar<{ sha: string }>('/git/blobs', { metodo: 'POST', corpo });
  const json = await criarBlob({ content: `${JSON.stringify(arquivo, null, 2)}\n`, encoding: 'utf-8' });
  const tree: { path: string; mode: '100644'; type: 'blob'; sha: string | null }[] = [
    { path: ARQUIVO, mode: '100644', type: 'blob', sha: json.sha },
  ];
  if (fotoNova) {
    const foto = await criarBlob({ content: fotoNova.base64, encoding: 'base64' });
    tree.push({ path: `${PASTA_FOTOS}/${fotoNova.nome}`, mode: '100644', type: 'blob', sha: foto.sha });
  }
  for (const nome of apagarFotos) tree.push({ path: `${PASTA_FOTOS}/${nome}`, mode: '100644', type: 'blob', sha: null });
  for (const { caminho, base64 } of imagens) {
    const blob = await criarBlob({ content: base64, encoding: 'base64' });
    tree.push({ path: `public/${caminho}`, mode: '100644', type: 'blob', sha: blob.sha });
  }
  for (const caminho of apagarImagens) tree.push({ path: `public/${caminho}`, mode: '100644', type: 'blob', sha: null });

  const novaArvore = await chamar<{ sha: string }>('/git/trees', { metodo: 'POST', corpo: { base_tree: base.tree.sha, tree } });
  const commit = await chamar<{ sha: string }>('/git/commits', { metodo: 'POST', corpo: { message: mensagem, tree: novaArvore.sha, parents: [shaBase] } });
  await chamar(`/git/refs/heads/${RAMO}`, { metodo: 'PATCH', corpo: { sha: commit.sha, force: false } });
  return commit.sha;
}
