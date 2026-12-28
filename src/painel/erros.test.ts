import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { explicar, FALHA_PARA_O_DONO, mensagemDaFalha, MOTIVOS, motivoDaFalha } from './erros';

describe('falhas do painel', () => {
  it('o dono da loja nunca vê o motivo técnico', () => {
    for (const motivo of MOTIVOS) expect(mensagemDaFalha(motivo, 502, false)).toBe(FALHA_PARA_O_DONO);
    expect(FALHA_PARA_O_DONO).not.toMatch(/github|chave|administrador|supabase|servidor|\d{3}/i);
    expect(FALHA_PARA_O_DONO).toMatch(/WhatsApp/);
  });
  it('o administrador vê o motivo, o código e o que fazer', () => {
    expect(mensagemDaFalha('chave', 502, true)).toMatch(/recusou a chave do painel \(502\)\. .*All repositories/);
    for (const motivo of MOTIVOS) expect(explicar(motivo).fazer).not.toBe('');
  });
  it('separa os motivos', () => {
    expect(motivoDaFalha(502, 'chave')).toBe('chave');
    expect(motivoDaFalha(503, 'sem-chave')).toBe('sem-chave');
    expect(motivoDaFalha(503, 'temporario')).toBe('temporario');
    expect(motivoDaFalha(403, 'arquivo')).toBe('arquivo');
    expect(motivoDaFalha(404, 'loja')).toBe('catalogo');
    expect(motivoDaFalha(502)).toBe('servidor');
    expect(motivoDaFalha(500)).toBe('github');
  });
  it('o banco aceita exatamente os mesmos motivos', () => {
    const sql = readFileSync('supabase/migrations/20261228_catalogo_erros.sql', 'utf8');
    const lista = sql.match(/motivo in \(([^)]+)\)/)![1].split(',').map((m) => m.trim().replace(/'/g, ''));
    expect(lista).toEqual([...MOTIVOS]);
  });
});
