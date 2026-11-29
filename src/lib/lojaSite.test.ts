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
});
