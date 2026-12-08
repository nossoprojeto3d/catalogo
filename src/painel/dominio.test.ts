import { describe, expect, it } from 'vitest';
import { conferirDominio, consultarDns, IPS_DO_GITHUB } from './dominio';

const dnsCerto = { a: [...IPS_DO_GITHUB], www: 'nossoprojeto3d.github.io' };

describe('conferência do domínio próprio', () => {
  it('tudo certo vira "Funcionando"', () => {
    const r = conferirDominio(dnsCerto, { certificado: 'approved', httpsObrigatorio: true }, true);
    expect(r.resumo).toEqual({ estado: 'ok', selo: 'Funcionando' });
  });

  it('DNS certo e cadeado saindo vira "Quase pronto"', () => {
    const r = conferirDominio(dnsCerto, { certificado: 'authorization_pending', httpsObrigatorio: false }, false);
    expect(r.resumo.selo).toBe('Quase pronto');
    expect(r.itens.map((i) => i.estado)).toEqual(['ok', 'ok', 'espera', 'espera']);
  });

  it('aponta o registro A que sobra e quantos faltam', () => {
    const r = conferirDominio({ a: ['185.199.108.153', '200.160.2.3'], www: null }, null, false);
    expect(r.resumo.selo).toBe('Falta o DNS');
    expect(r.itens[0].texto).toBe('1 de 4 certos. Apague no registro.br: 200.160.2.3.');
    expect(r.itens[1].texto).toContain('Falta o CNAME www');
  });

  it('www apontando para outro lugar', () => {
    const r = conferirDominio({ ...dnsCerto, www: 'parking.registro.br' }, null, false);
    expect(r.itens[1]).toMatchObject({ estado: 'falta', texto: 'Aponta para parking.registro.br. Troque para nossoprojeto3d.github.io no registro.br.' });
  });

  it('erro do certificado é problema, não espera', () => {
    const r = conferirDominio(dnsCerto, { certificado: 'errored', httpsObrigatorio: false }, false);
    expect(r.itens[3].estado).toBe('falta');
    expect(r.resumo.selo).toBe('Com problema');
  });

  it('lê as respostas do dns.google', async () => {
    const respostas: Record<string, unknown> = {
      'https://dns.google/resolve?name=loja.com.br&type=A': { Answer: IPS_DO_GITHUB.map((data) => ({ type: 1, data })) },
      'https://dns.google/resolve?name=www.loja.com.br&type=CNAME': { Answer: [{ type: 5, data: 'NossoProjeto3D.github.io.' }] },
    };
    const dns = await consultarDns('loja.com.br', async (u) => ({ ok: true, json: async () => respostas[u] }));
    expect(dns).toEqual(dnsCerto);
  });
});
