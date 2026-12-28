import { describe, expect, it } from 'vitest';
import { FALHA_PARA_O_DONO, mensagemDaFalha } from './erros';

describe('mensagem de falha do servidor no painel', () => {
  it('o dono da loja nunca vê o motivo técnico', () => {
    for (const status of [404, 500, 502, 503]) {
      const mensagem = mensagemDaFalha(status, 'main', false);
      expect(mensagem).toBe(FALHA_PARA_O_DONO);
      expect(mensagem).not.toMatch(/github|chave|administrador|main|\d{3}/i);
    }
  });
  it('o administrador vê o motivo', () => {
    expect(mensagemDaFalha(502, 'main', true)).toMatch(/chave do painel/);
    expect(mensagemDaFalha(503, 'main', true)).toMatch(/chave do painel/);
    expect(mensagemDaFalha(404, 'main', true)).toMatch(/versão main/);
    expect(mensagemDaFalha(500, 'main', true)).toMatch(/500/);
  });
});
