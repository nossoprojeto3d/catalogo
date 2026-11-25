import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { categoriasDoArquivo, montarCategoria, type ArquivoCatalogo, type Peca } from '../lib/catalogo';
import { completarLoja, LOJA_PADRAO, type Banner } from '../lib/loja';
import { aplicarBanner, aplicarLoja, bannerVazio, errosDaLoja, errosDoBanner, imagemPropria, lojaSemErros, moverBanner, promptDoBanner, removerBanner } from './banners';
import { promptDaFoto } from './promptFoto';
import { acharPeca, aplicarPeca, descreverMudanca, errosDaPeca, gerarCodigo, mesmaPeca, normalizarPreco, removerPeca } from './pecas';

const peca = (codigo: string, extra: Partial<Peca> = {}): Peca => ({
  nome: codigo, codigo, descricao: '', preco: '10,00', foto: '', cores: [], combos: {}, maisVendido: null, esgotado: false, ...extra,
});
const arquivo: ArquivoCatalogo = {
  categorias: [
    { nome: 'Kids', produtos: [peca('KID-02'), peca('KID-23'), peca('SEN-05')] },
    { nome: 'Natal', produtos: [] },
  ],
};

describe('arquivo real do catálogo', () => {
  const real: ArquivoCatalogo = JSON.parse(readFileSync('public/catalogo.json', 'utf8'));
  const todas = real.categorias.flatMap((c) => c.produtos);

  it('toda peça tem nome e código, sem repetir', () => {
    expect(todas.length).toBeGreaterThan(0);
    expect(todas.every((p) => p.nome && p.codigo)).toBe(true);
    expect(todas.some((p) => 'precoPromocional' in p)).toBe(false);
    expect(new Set(todas.map((p) => p.codigo.toLowerCase())).size).toBe(todas.length);
  });

  it('vira categorias do site, sem as vazias', () => {
    const categorias = categoriasDoArquivo(real);
    expect(categorias.every((c) => c.produtos.length > 0 && c.produtos.every((p) => p.categoria === c.nome))).toBe(true);
  });

  it('banners com imagem existente, destino válido e sem id repetido', () => {
    const banners = real.banners ?? [];
    expect(new Set(banners.map((b) => b.id)).size).toBe(banners.length);
    for (const b of banners) {
      expect(b.titulo && b.botao, b.id).toBeTruthy();
      expect(b.destino, b.id).toMatch(/^#(produtos|brindes|categoria\/.+)$/);
      expect(b.fundo, b.id).toMatch(/^#[0-9a-f]{6}$/i);
      expect(['arco', 'cartao', 'inteira']).toContain(b.forma);
      if (b.imagem) expect(existsSync(`public/${b.imagem}`), `imagem de ${b.id}: ${b.imagem}`).toBe(true);
    }
  });

  it('loja do arquivo passa nas regras do painel', () => {
    expect(lojaSemErros(errosDaLoja(completarLoja(real.loja)))).toBe(true);
  });
});

describe('painel', () => {
  it('normaliza o preço digitado', () => {
    expect(normalizarPreco('69,9')).toBe('69,90');
    expect(normalizarPreco('69.90')).toBe('69,90');
    expect(normalizarPreco('R$ 1.234,50')).toBe('1234,50');
    expect(normalizarPreco('10')).toBe('10,00');
    expect(normalizarPreco('  ')).toBe('');
  });

  it('gera o próximo código sem repetir', () => {
    expect(gerarCodigo(arquivo, 'Kids')).toBe('KID-24');
    expect(gerarCodigo(arquivo, 'Natal')).toBe('NAT-01');
    expect(gerarCodigo(arquivo, 'Órgãos Novos')).toBe('ORG-01');
    expect(gerarCodigo({ categorias: [{ nome: 'A', produtos: [peca('ORG-07')] }] }, 'Órgãos')).toBe('ORG-08');
  });

  it('salva, troca de categoria e apaga sem alterar o original', () => {
    const editado = aplicarPeca(arquivo, peca('KID-02', { preco: '20,00' }), 'Natal');
    expect(acharPeca(editado, 'kid-02')).toEqual({ categoria: 'Natal', peca: peca('KID-02', { preco: '20,00' }) });
    expect(editado.categorias[0].produtos.map((p) => p.codigo)).toEqual(['KID-23', 'SEN-05']);
    expect(arquivo.categorias[0].produtos).toHaveLength(3);
    expect(acharPeca(removerPeca(editado, 'KID-02'), 'KID-02')).toBeNull();
    expect(aplicarPeca(arquivo, peca('NOV-01'), 'Nova').categorias.at(-1)?.nome).toBe('Nova');
  });

  it('importa a promoção antiga como o preço que o cliente já pagava', () => {
    const cab = ['Produto', 'Codigo', 'Preco', 'PrecoPromocional'];
    const { produtos } = montarCategoria('A', [cab, ['Com', 'A-1', '24,90', '19,90'], ['Sem', 'A-2', '24,90', ''], ['Errada', 'A-3', '20,00', '25,00']]);
    expect(produtos.map((p) => p.preco)).toEqual(['19,90', '20,00', '24,90']);
  });

  it('reconhece peça alterada por outra pessoa', () => {
    const a = { peca: peca('KID-02'), categoria: 'Kids' };
    expect(mesmaPeca(a, { peca: peca('KID-02'), categoria: 'Kids' })).toBe(true);
    expect(mesmaPeca(a, { peca: peca('KID-02', { preco: '11,00' }), categoria: 'Kids' })).toBe(false);
    expect(mesmaPeca(a, { peca: peca('KID-02'), categoria: 'Natal' })).toBe(false);
  });

  it('avisa o que falta antes de salvar', () => {
    const base = { nome: 'Peça', preco: '10', categoria: 'Kids', esgotado: false };
    expect(errosDaPeca(base)).toEqual([]);
    expect(errosDaPeca({ ...base, nome: ' ' })).toEqual(['Escreva o nome da peça.']);
    expect(errosDaPeca({ ...base, categoria: '' })).toEqual(['Escolha a categoria.']);
    expect(errosDaPeca({ ...base, preco: '' })).toEqual(['Escreva o preço da peça.']);
    expect(errosDaPeca({ ...base, preco: '', esgotado: true })).toEqual([]);
  });

  it('monta o prompt da foto com o padrão do catálogo', () => {
    expect(promptDaFoto(' Azeite Sensorial ')).toContain('Produto: Azeite Sensorial.');
    expect(promptDaFoto('')).not.toContain('Produto:');
    expect(promptDaFoto('A')).toContain('1200 x 900 pixels');
    expect(promptDaFoto('A')).toContain('faixa central de 675 pixels');
  });

  it('descreve a mudança no histórico', () => {
    const antes = { peca: peca('KID-07'), categoria: 'Kids' };
    expect(descreverMudanca(null, antes, true, 'Thai')).toBe('Adicionar KID-07 pelo painel (Thai)');
    expect(descreverMudanca(antes, { peca: peca('KID-07', { preco: '20,00' }), categoria: 'Kids' }, false, 'Thai')).toBe('Alterar preço de KID-07 pelo painel (Thai)');
    expect(descreverMudanca(antes, { peca: peca('KID-07', { preco: '20,00' }), categoria: 'Kids' }, true, 'Thai')).toBe('Alterar preço e foto de KID-07 pelo painel (Thai)');
    expect(descreverMudanca(antes, { peca: peca('KID-07', { esgotado: true }), categoria: 'Kids' }, false, 'Thai')).toBe('Esgotar KID-07 pelo painel (Thai)');
  });
});

describe('banners e loja no painel', () => {
  const banner = (id: string, extra: Partial<Banner> = {}): Banner => ({ ...bannerVazio(id), titulo: id, destino: '#produtos', imagem: 'imagens/X.jpg', ...extra });
  const comBanners: ArquivoCatalogo = { ...arquivo, banners: [banner('a'), banner('b'), banner('c')], loja: LOJA_PADRAO };

  it('salvar ou apagar uma peça mantém banners e loja', () => {
    const depois = removerPeca(aplicarPeca(comBanners, peca('KID-99'), 'Kids'), 'KID-02');
    expect(depois.banners).toEqual(comBanners.banners);
    expect(depois.loja).toEqual(comBanners.loja);
  });

  it('cria, altera, muda a ordem e apaga sem mexer no original', () => {
    const novo = aplicarBanner(comBanners, banner('d'));
    expect(novo.banners?.map((b) => b.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(aplicarBanner(novo, banner('b', { titulo: 'Novo' })).banners?.[1].titulo).toBe('Novo');
    expect(moverBanner(comBanners, 'b', -1).banners?.map((b) => b.id)).toEqual(['b', 'a', 'c']);
    expect(moverBanner(comBanners, 'a', -1)).toBe(comBanners);
    expect(removerBanner(comBanners, 'c').banners?.map((b) => b.id)).toEqual(['a', 'b']);
    expect(comBanners.banners?.map((b) => b.id)).toEqual(['a', 'b', 'c']);
  });

  it('só apaga do site a arte enviada, nunca a foto de uma peça', () => {
    expect(imagemPropria('banners/natal-x1.jpg')).toBe(true);
    expect(imagemPropria('imagens/DEC-05.jpg')).toBe(false);
  });

  it('avisa o que falta no banner', () => {
    expect(errosDoBanner({ titulo: '', botao: '', destino: '' }, false)).toEqual({
      titulo: 'Escreva o título.', botao: 'Escreva o texto do botão.', destino: 'Escolha para onde o banner leva.', imagem: 'Envie a imagem do banner.',
    });
    expect(errosDoBanner({ titulo: 'Natal', botao: 'Ver', destino: '#produtos' }, true)).toEqual({});
  });

  it('monta o prompt da arte com tema, identidade e sem texto na imagem', () => {
    const texto = promptDoBanner({ tema: 'Dia das Mães', identidade: 'Aquarela', fundo: '#17492f', forma: 'arco', titulo: '' });
    expect(texto).toContain('Tema: Dia das Mães.');
    expect(texto).toContain('Identidade visual: Aquarela.');
    expect(texto).toContain('verde natal (#17492f)');
    expect(texto).toContain('1200 x 900');
    expect(texto).toContain('Nenhum texto');
    expect(texto).not.toMatch(/\n{3,}/);
  });

  it('confere a loja antes de salvar', () => {
    expect(lojaSemErros(errosDaLoja(LOJA_PADRAO))).toBe(true);
    const erros = errosDaLoja({ ...LOJA_PADRAO, whatsapp: '62993152843', combos: [{ quantidade: 10, desconto: 5 }, { quantidade: 10, desconto: 9 }], avisos: [{ id: 'x', ativo: true, categoria: '', etiqueta: '', titulo: 'T', minimo: 3, desconto: 10, fundo: '#17492f' }] });
    expect(erros.whatsapp).toBeTruthy();
    expect(erros.combos).toBe('Dois combos com a mesma quantidade.');
    expect(erros.avisos[0]).toBe('Escolha a categoria do aviso.');
    expect(aplicarLoja(arquivo, LOJA_PADRAO).categorias).toBe(arquivo.categorias);
  });
});
