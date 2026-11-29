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

describe('aba Loja', () => {
  it('Instagram é opcional e o Antes de pedir pede título e texto juntos', async () => {
    const { errosDaLoja } = await import('./banners');
    const { completarLoja, ehAntesDePedirPadrao, ANTES_DE_PEDIR_PADRAO } = await import('../lib/loja');
    const base = completarLoja({ whatsapp: '5534996562348', instagram: '' });
    expect(errosDaLoja(base)).toEqual({});
    expect(errosDaLoja({ ...base, instagram: 'tem espaço' }).instagram).toBeTruthy();
    expect(errosDaLoja({ ...base, antesDePedir: [{ titulo: 'Garantia', texto: ' ' }] }).antesDePedir).toBeTruthy();
    expect(errosDaLoja({ ...base, antesDePedir: [{ titulo: '', texto: '' }] }).antesDePedir).toBeUndefined();
    // Depois de salvo, o arquivo traz uma cópia: continua reconhecido como o texto da Nosso Projeto.
    expect(ehAntesDePedirPadrao(JSON.parse(JSON.stringify(ANTES_DE_PEDIR_PADRAO)))).toBe(true);
  });
});

describe('primeira entrada no painel', () => {
  it('abre na Identidade só enquanto logo e cores são as do modelo', async () => {
    const { marcaDoModelo } = await import('../lib/marca');
    const modelo = { nome: 'Loja Teste', corBarra: '#23261c', corDestaque: '#c6f432', logo: 'logo.svg', proporcao: 1 };
    expect(marcaDoModelo(modelo)).toBe(true);
    expect(marcaDoModelo({ ...modelo, corBarra: '#ff0000' })).toBe(false);
    expect(marcaDoModelo({ ...modelo, logo: 'marca/logo-123.svg' })).toBe(false);
    // A Nosso Projeto (padrão) nunca cai nessa regra.
    expect(marcaDoModelo({})).toBe(false);
  });
});

describe('onde o painel grava', () => {
  it('site publicado (nosso ou domínio da loja) grava na main; máquina local, na teste', async () => {
    const { ehLocal } = await import('./local');
    for (const h of ['localhost', '127.0.0.1', '192.168.0.12', '10.0.0.5', '172.20.1.1', 'meu-mac.local']) expect(ehLocal(h)).toBe(true);
    for (const h of ['nossoprojeto3d.com.br', 'www.nossoprojeto3d.com.br', 'lojadolucca.com.br', '172.32.0.1']) expect(ehLocal(h)).toBe(false);
  });
});
