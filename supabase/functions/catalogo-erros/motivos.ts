// Motivos das falhas do painel e o que fazer em cada um. Usado pelo painel (src/painel/erros.ts) e pelo e-mail.
export const MOTIVOS = ['chave', 'sem-chave', 'temporario', 'arquivo', 'catalogo', 'github', 'servidor', 'inesperado'] as const;
export type Motivo = (typeof MOTIVOS)[number];

// Para o administrador: o que houve e o que fazer.
const EXPLICACAO: Record<Motivo, { titulo: string; fazer: string }> = {
  chave: { titulo: 'O GitHub recusou a chave do painel', fazer: 'Confira no GitHub se a chave não venceu e se tem acesso a All repositories, com Contents em Read and write.' },
  'sem-chave': { titulo: 'A chave do GitHub não está configurada', fazer: 'Cadastre o segredo GITHUB_TOKEN no Supabase, em Edge Functions > Secrets.' },
  temporario: { titulo: 'O banco não respondeu', fazer: 'Costuma passar sozinho. Se repetir, veja se o Supabase está no ar.' },
  arquivo: { titulo: 'O servidor recusou o arquivo enviado', fazer: 'Peça ao dono a foto ou a logo que ele tentou enviar.' },
  catalogo: { titulo: 'O catálogo da loja não foi encontrado no GitHub', fazer: 'Confira se o repositório da loja ainda existe.' },
  github: { titulo: 'O GitHub não respondeu como esperado', fazer: 'Costuma passar sozinho. Se repetir, veja se o GitHub está no ar.' },
  servidor: { titulo: 'O servidor do painel falhou', fazer: 'Costuma passar sozinho. Se repetir, veja os registros da função catalogo-github no Supabase.' },
  inesperado: { titulo: 'O painel teve um erro inesperado', fazer: 'Abra o painel da loja, repita o que o dono estava fazendo e peça a correção.' },
};

export const explicar = (motivo: Motivo) => EXPLICACAO[motivo] ?? EXPLICACAO.inesperado;
