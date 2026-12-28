import { explicar, type Motivo } from './motivos.ts';

export type ErroParaEmail = { slug: string; motivo: Motivo; status: number; criado_em: string };

// O começo do assunto é fixo de propósito: a IA que lê a caixa de entrada reconhece por ele.
export const MARCA_DO_ASSUNTO = '[ERRO CATÁLOGO]';

// Uma IA lê este e-mail: nada do que o dono da loja escreve entra aqui (tela e aparelho ficam só no painel).
export function montarEmail(e: ErroParaEmail, loja: { nome: string; dominio: string | null }) {
  const { titulo, fazer } = explicar(e.motivo);
  const site = loja.dominio ? `https://${loja.dominio}/` : `https://nossoprojeto3d.com.br/${e.slug}/`;
  const quando = new Date(e.criado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
  return {
    subject: `${MARCA_DO_ASSUNTO} ${loja.nome}: ${titulo}`,
    text: [
      `A loja ${loja.nome} teve um problema no painel do catálogo.`,
      '',
      `Loja: ${loja.nome} (${e.slug})`,
      `Quando: ${quando} (horário de Brasília)`,
      `Motivo: ${titulo}${e.status ? ` (${e.status})` : ''}`,
      `O que fazer: ${fazer}`,
      '',
      `Painel da loja: ${site}painel/`,
      'Tela, aparelho e botão de resolvido: https://nossoprojeto3d.com.br/catalogo/painel/',
      '',
      'O dono da loja viu só um aviso simples, com o WhatsApp da Nosso Projeto 3D.',
    ].join('\n'),
  };
}

// Teste mensal (pg_cron): mantém a chave do Brevo em uso. Assunto diferente de propósito, para a IA
// da caixa de entrada não tratar como erro.
export const ASSUNTO_DO_TESTE = '[TESTE CATÁLOGO] O e-mail de erro das lojas está funcionando';

export function montarEmailDeTeste() {
  return {
    subject: ASSUNTO_DO_TESTE,
    text: [
      'Teste mensal automático do e-mail de erro do painel do catálogo.',
      '',
      'Se este e-mail chegou, os avisos de erro das lojas continuam saindo. Não precisa fazer nada.',
      'Ele existe porque o Brevo desativa a chave depois de 90 dias sem uso.',
      '',
      'Se no começo de um mês ele não chegar, confira a chave catalogo-erros no Brevo e o segredo BREVO_KEY no Supabase.',
    ].join('\n'),
  };
}
