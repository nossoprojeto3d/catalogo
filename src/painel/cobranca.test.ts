import { describe, expect, it } from 'vitest';
import { avisoDaMensalidade, avisosDaCobranca, cobrancaVazia, dataCurta, diasAte, lerValor, mesSeguinte, valorEmReais } from './cobranca';

const hoje = '2026-12-01';
const base = { ...cobrancaVazia('lucca'), valor: 49.9 };

describe('lembretes de cobrança', () => {
  it('conta os dias até o vencimento', () => {
    expect(diasAte('2026-12-04', hoje)).toBe(3);
    expect(diasAte('2026-11-26', hoje)).toBe(-5);
    expect(diasAte('2027-03-01', '2027-02-28')).toBe(1);
  });

  it('avisa a mensalidade 7 dias antes e quando atrasa', () => {
    expect(avisosDaCobranca({ ...base, vence: '2026-12-20' }, hoje, false)).toEqual([]);
    expect(avisosDaCobranca({ ...base, vence: '2026-12-04' }, hoje, false)[0].texto).toBe('Mensalidade vence em 3 dias');
    expect(avisosDaCobranca({ ...base, vence: hoje }, hoje, false)[0].texto).toBe('Mensalidade vence hoje');
    expect(avisosDaCobranca({ ...base, vence: '2026-11-30' }, hoje, false)[0]).toMatchObject({ tom: 'atrasada', texto: 'Mensalidade atrasada 1 dia' });
  });

  it('cortesia não cobra mensalidade, mas o domínio continua avisando', () => {
    const c = { ...base, cortesia: true, vence: '2026-11-01', dominio_vence: '2026-12-10' };
    expect(avisosDaCobranca(c, hoje, true).map((a) => a.texto)).toEqual(['Domínio vence em 9 dias', 'Cortesia']);
  });

  it('domínio avisa 30 dias antes e só se a loja tiver domínio', () => {
    const c = { ...base, dominio_vence: '2026-12-25' };
    expect(avisosDaCobranca(c, hoje, false)).toEqual([]);
    expect(avisosDaCobranca(c, hoje, true)[0].texto).toBe('Domínio vence em 24 dias');
    expect(avisosDaCobranca({ ...c, dominio_vence: '2026-11-20' }, hoje, true)[0].texto).toBe('Domínio atrasado 11 dias');
  });

  it('o mais urgente vem primeiro e sem datas não há aviso', () => {
    const c = { ...base, vence: '2026-12-05', dominio_vence: '2026-11-29' };
    expect(avisosDaCobranca(c, hoje, true)[0].tom).toBe('atrasada');
    expect(avisosDaCobranca(cobrancaVazia('x'), hoje, true)).toEqual([]);
    expect(avisosDaCobranca(undefined, hoje, true)).toEqual([]);
  });

  it('"Paga" leva o vencimento para o mês seguinte', () => {
    expect(mesSeguinte('2026-12-05')).toBe('2027-01-05');
    expect(mesSeguinte('2027-01-31')).toBe('2027-02-28');
    expect(mesSeguinte('2028-01-31')).toBe('2028-02-29');
  });

  it('lê o valor digitado de vários jeitos', () => {
    expect(lerValor('49,90')).toBe(49.9);
    expect(lerValor('R$ 1.234,56')).toBe(1234.56);
    expect(lerValor('39.9')).toBe(39.9);
    expect(lerValor('')).toBeNull();
    expect(lerValor('abc')).toBeNaN();
    expect(dataCurta('2026-12-05')).toBe('05/12/2026');
  });
});

describe('aviso de mensalidade para o dono', () => {
  const m = { valor: 49.9, vence: '2027-01-05' };
  it('não aparece antes dos 7 dias nem sem cobrança', () => {
    expect(avisoDaMensalidade(m, '2026-12-28')).toBeNull();
    expect(avisoDaMensalidade(null, '2027-01-04')).toBeNull();
  });
  it('avisa 7 dias antes, no dia e atrasada', () => {
    expect(avisoDaMensalidade(m, '2026-12-29')).toEqual({ atrasada: false, titulo: 'Sua mensalidade vence em 7 dias', detalhe: `${valorEmReais(49.9)} · dia 05/01/2027` });
    expect(avisoDaMensalidade(m, '2027-01-04')?.titulo).toBe('Sua mensalidade vence em 1 dia');
    expect(avisoDaMensalidade(m, '2027-01-05')?.titulo).toBe('Sua mensalidade vence hoje');
    expect(avisoDaMensalidade(m, '2027-01-08')).toMatchObject({ atrasada: true, titulo: 'Sua mensalidade está atrasada há 3 dias' });
  });
  it('sem valor mostra só a data', () => {
    expect(avisoDaMensalidade({ valor: null, vence: '2027-01-05' }, '2027-01-05')?.detalhe).toBe('dia 05/01/2027');
  });
});
