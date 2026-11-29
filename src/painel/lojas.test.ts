import { describe, expect, it } from 'vitest';
import { conferirLoja, mensagemDaLoja, zapCompleto } from './Lojas';
import { enderecoDoNome } from './nuvem';

const valida = { nome: 'Loja do Lucca', slug: 'loja-do-lucca', email: 'lucca@gmail.com', whatsapp: '(11) 98765-4321', instagram: '' };

describe('loja nova', () => {
  it('monta o endereço a partir do nome, sem acento nem símbolo', () => {
    expect(enderecoDoNome('Ateliê da Duda!')).toBe('atelie-da-duda');
    expect(enderecoDoNome('  --3D & Cia--  ')).toBe('3d-cia');
    expect(enderecoDoNome('a'.repeat(40)).length).toBe(30);
  });

  it('completa o WhatsApp com o 55', () => {
    expect(zapCompleto('(11) 98765-4321')).toBe('5511987654321');
    expect(zapCompleto('5562993152843')).toBe('5562993152843');
    expect(zapCompleto('(62) 3333-4444')).toBe('556233334444');
  });

  it('confere os campos antes de criar', () => {
    expect(conferirLoja(valida)).toBeNull();
    expect(conferirLoja({ ...valida, nome: ' ' })).toMatch(/nome/);
    expect(conferirLoja({ ...valida, slug: 'a' })).toMatch(/endereço/);
    expect(conferirLoja({ ...valida, slug: '-lucca' })).toMatch(/endereço/);
    expect(conferirLoja({ ...valida, email: 'lucca' })).toMatch(/Gmail/);
    expect(conferirLoja({ ...valida, whatsapp: '98765' })).toMatch(/WhatsApp/);
  });

  it('a mensagem para o dono traz site, painel e Gmail', () => {
    const msg = mensagemDaLoja({ ...valida, site: 'https://nossoprojeto3d.com.br/lucca/', painel: 'https://nossoprojeto3d.com.br/lucca/painel/' });
    expect(msg).toContain('Loja do Lucca');
    expect(msg).toContain('/lucca/painel/');
    expect(msg).toContain('lucca@gmail.com');
  });
});
