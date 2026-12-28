import { explicar, MOTIVOS, type Motivo } from '../../supabase/functions/catalogo-erros/motivos';

export { explicar, MOTIVOS, type Motivo };

// Falhas do painel que não são culpa de quem está usando. O dono da loja recebe um texto simples e o
// WhatsApp da Nosso Projeto 3D; o motivo técnico vai para o administrador (tela Erros).

export const FALHA_PARA_O_DONO = 'Não foi possível concluir agora. Fale com a gente no WhatsApp pelo botão Ajuda, no topo.';

// `painel` é o código que a função catalogo-github devolve quando é ela que recusa.
export function motivoDaFalha(status: number, painel?: unknown): Motivo {
  if (painel === 'chave' || painel === 'sem-chave' || painel === 'temporario') return painel;
  if (painel === 'arquivo' || painel === 'caminho') return 'arquivo';
  if (status === 404) return 'catalogo';
  if (status === 502 || status === 503 || status === 504) return 'servidor';
  return 'github';
}

export function mensagemDaFalha(motivo: Motivo, status: number, admin: boolean): string {
  if (!admin) return FALHA_PARA_O_DONO;
  const { titulo, fazer } = explicar(motivo);
  return `${titulo}${status ? ` (${status})` : ''}. ${fazer}`;
}
