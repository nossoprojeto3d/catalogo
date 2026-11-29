import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trocarLoja, zapLegivel } from '../../scripts/plugin-loja';

describe('site de cada loja', () => {
  it('formata o WhatsApp e nunca usa o da Nosso Projeto em loja sem número', () => {
    expect(zapLegivel('5511987654321')).toBe('(11) 98765-4321');
    expect(zapLegivel('')).toBe('');
  });

  it('troca nome, endereço e WhatsApp no HTML', () => {
    const html = '<title>Catálogo - Nosso Projeto 3D</title><meta content="https://nossoprojeto3d.com.br/catalogo/og-image.jpg">WhatsApp: (62) 99315-2843.';
    const novo = trocarLoja(html, { nome: 'Loja do "Lucca"', site: 'https://nossoprojeto3d.com.br/lucca/', whatsapp: '5511987654321' });
    expect(novo).toBe('<title>Catálogo - Loja do &quot;Lucca&quot;</title><meta content="https://nossoprojeto3d.com.br/lucca/og-image.jpg">WhatsApp: (11) 98765-4321.');
  });

  it('tira "impressas em 3D" da descrição das outras lojas e mantém a da Nosso Projeto', () => {
    const html = readFileSync('index.html', 'utf8');
    const outra = trocarLoja(html, { nome: 'Lucca', site: 'https://nossoprojeto3d.com.br/lucca/', whatsapp: '5511987654321' });
    expect(outra).not.toMatch(/3D|Nosso Projeto/);
    expect(outra).toContain('Catálogo digital Lucca: escolha');
    expect(outra).not.toContain('medicao.js');
    const nossa = trocarLoja(html, { nome: 'Nosso Projeto 3D', site: 'https://nossoprojeto3d.com.br/catalogo/', whatsapp: '5562993152843' });
    expect(nossa).toBe(html);
  });
});

describe('loja nova não herda a Nosso Projeto', () => {
  it('WhatsApp e Instagram vazios continuam vazios; sem o campo, vale o padrão', async () => {
    const { completarLoja, ANTES_DE_PEDIR_PADRAO } = await import('./loja');
    const nova = completarLoja({ whatsapp: '', instagram: '', antesDePedir: [] });
    expect(nova.whatsapp).toBe('');
    expect(nova.instagram).toBe('');
    expect(nova.antesDePedir).toEqual([]);
    const antiga = completarLoja({});
    expect(antiga.whatsapp).toBe('5562993152843');
    expect(antiga.antesDePedir).toBe(ANTES_DE_PEDIR_PADRAO);
  });
});

describe('loja bloqueada', () => {
  it('publica só a marca, sem produtos nem banners', async () => {
    const { arquivoDeLojaBloqueada, lojaBloqueada } = await import('./catalogo');
    const arquivo = { categorias: [{ nome: 'Produtos', produtos: [] }], banners: [], marca: { nome: 'Lucca' }, loja: { whatsapp: '5511987654321' }, bloqueio: { ativo: true } };
    expect(lojaBloqueada(arquivo)).toBe(true);
    expect(lojaBloqueada({ bloqueio: { ativo: false } })).toBe(false);
    expect(lojaBloqueada({})).toBe(false);
    expect(arquivoDeLojaBloqueada(arquivo)).toEqual({ categorias: [], banners: [], marca: { nome: 'Lucca' }, bloqueio: { ativo: true } });
  });
});
