import { describe, expect, it } from 'vitest';
import { descreverAparelho, linkDeAjuda, mensagemDeAjuda } from './ajuda';

describe('ajuda do painel', () => {
  const c = { loja: 'Malucca 3d', endereco: 'https://nossoprojeto3d.com.br/malucca-3d/', conta: 'Malucca3d', tela: 'Banners › editando "Natal"', aparelho: 'iPhone, Safari' };
  it('diz qual loja, quem, onde e em que aparelho', () => {
    const m = mensagemDeAjuda(c);
    expect(m).toContain('Loja: Malucca 3d (nossoprojeto3d.com.br/malucca-3d)');
    expect(m).toContain('Conta: Malucca3d');
    expect(m).toContain('Tela: Banners › editando "Natal"');
    expect(m).toContain('print da tela');
  });
  it('já conta o problema quando o painel falhou', () => {
    const m = mensagemDeAjuda({ ...c, problema: 'não consegui salvar' });
    expect(m).toContain('O que aconteceu: não consegui salvar');
    expect(m).not.toContain('escreva aqui');
  });
  it('vai sempre para o WhatsApp da Nosso Projeto 3D', () => {
    expect(linkDeAjuda(c)).toMatch(/^https:\/\/wa\.me\/5562993152843\?text=/);
  });
  it('reconhece o aparelho', () => {
    expect(descreverAparelho('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1')).toBe('iPhone, Safari');
    expect(descreverAparelho('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36')).toBe('Android, Chrome');
    expect(descreverAparelho('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.5 Safari/605.1.15')).toBe('Mac, Safari');
  });
});
