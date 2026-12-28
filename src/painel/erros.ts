// Falha do servidor ou do GitHub: só o administrador vê o motivo técnico. O dono da loja não
// tem o que fazer com ele, então recebe um texto simples que leva ao botão Ajuda.
export const FALHA_PARA_O_DONO = 'Não foi possível concluir agora. Tente de novo em alguns minutos. Se continuar, toque em Ajuda, no topo.';

export function mensagemDaFalha(status: number, ramo: string, admin: boolean): string {
  if (!admin) return FALHA_PARA_O_DONO;
  if (status === 502 || status === 503) return 'O GitHub recusou a chave do painel: ela venceu, não foi configurada ou não tem permissão para gravar nesta loja.';
  if (status === 404) return `Não encontrei o catálogo na versão ${ramo} do GitHub.`;
  return `O GitHub não respondeu como esperado (${status}). Tente de novo em instantes.`;
}
