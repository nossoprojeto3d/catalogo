import { describe, expect, it } from 'vitest';
import { destinoComSessao, lerSessaoDaPonte, linkDaPonte, usaPonte } from './ponte';
import type { Session } from '@supabase/supabase-js';

const sessao = { access_token: 'aaa.bbb.ccc', refresh_token: 'r+/=1' } as Session;

describe('ponte de login', () => {
  it('só lojas fora de nossoprojeto3d.com.br usam a ponte', () => {
    expect(usaPonte('malucca3d.com.br')).toBe(true);
    expect(usaPonte('nossoprojeto3d.com.br')).toBe(false);
    expect(usaPonte('localhost')).toBe(false);
    expect(usaPonte('192.168.0.10')).toBe(false);
  });

  it('o link leva à central com a loja e o endereço de origem', () => {
    expect(linkDaPonte('malucca-3d', 'malucca3d.com.br')).toBe('https://nossoprojeto3d.com.br/catalogo/painel/?entrar=malucca-3d&de=malucca3d.com.br');
  });

  it('manda a sessão só para o domínio cadastrado (ou o endereço da Nosso Projeto)', () => {
    expect(destinoComSessao('malucca-3d', 'malucca3d.com.br', sessao)).toMatch(/^https:\/\/malucca3d\.com\.br\/painel\/#ponte=/);
    expect(destinoComSessao('loja-x', null, sessao)).toMatch(/^https:\/\/nossoprojeto3d\.com\.br\/loja-x\/painel\/#ponte=/);
  });

  it('a sessão vai e volta igual', () => {
    const hash = '#' + destinoComSessao('malucca-3d', 'malucca3d.com.br', sessao).split('#')[1];
    expect(lerSessaoDaPonte(hash)).toEqual({ access_token: sessao.access_token, refresh_token: sessao.refresh_token });
    expect(lerSessaoDaPonte('#ponte=lixo')).toBeNull();
    expect(lerSessaoDaPonte('')).toBeNull();
  });
});
