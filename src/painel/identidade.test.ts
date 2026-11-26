import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ArquivoCatalogo } from '../lib/catalogo';
import { completarMarca, contraste, poucoContraste, corDeTexto, MARCA_PADRAO, textoSobre, variaveisDaMarca } from '../lib/marca';
import { aplicarMarcaNoArquivo, arquivoDaMarca, caminhoDaMarca, errosDaMarca, marcaSemErros, mesmaMarca, normalizarCor, precisaDeIcones } from './identidade';

describe('marca', () => {
  it('cores padrão dão exatamente as variáveis do styles.css', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    for (const [nome, valor] of Object.entries(variaveisDaMarca(MARCA_PADRAO))) {
      if (nome.startsWith('--color-')) expect(css).toContain(`${nome}: ${valor};`);
    }
  });

  it('texto sobre a cor fica legível', () => {
    expect(textoSobre('#c6f432')).toBe('#23261c');
    expect(textoSobre('#17492f')).toBe('#ffffff');
    for (const cor of ['#c6f432', '#ffd400', '#e0338a', '#1f2d4f', '#ffffff']) {
      // Escolhe sempre o lado com mais contraste; meio-tom (rosa) não chega a 4,5 com nenhum.
      const outro = textoSobre(cor) === '#ffffff' ? '#23261c' : '#ffffff';
      expect(contraste(cor, textoSobre(cor))).toBeGreaterThanOrEqual(contraste(cor, outro));
      expect(contraste(cor, textoSobre(cor))).toBeGreaterThanOrEqual(3.5);
      expect(contraste(corDeTexto(cor), '#f8f9f4')).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('aponta cor com pouco contraste', () => {
    expect(poucoContraste('#c6f432')).toBe(false);
    expect(poucoContraste('#e0338a')).toBe(true);
  });

  it('marca nova muda as variáveis derivadas', () => {
    const v = variaveisDaMarca({ corBarra: '#17492f', corDestaque: '#e0338a' });
    expect(v['--color-barra']).toBe('#17492f');
    expect(v['--color-sobre-barra']).toBe('#ffffff');
    expect(v['--color-acento-escuro']).not.toBe('#4a6400');
  });

  it('arquivo sem marca ou com campo errado usa o padrão, campo por campo', () => {
    expect(completarMarca(undefined)).toEqual(MARCA_PADRAO);
    const m = completarMarca({ nome: '  Loja da Ana ', corBarra: 'verde', corDestaque: '#FFD400', proporcao: -1, logoCores: 'x' as never });
    expect(m.nome).toBe('Loja da Ana');
    expect(m.corBarra).toBe(MARCA_PADRAO.corBarra);
    expect(m.corDestaque).toBe('#ffd400');
    expect(m.proporcao).toBe(MARCA_PADRAO.proporcao);
    expect(m.logoCores).toBe('texto');
  });

  it('arquivos da marca no catálogo existem', () => {
    const real: ArquivoCatalogo = JSON.parse(readFileSync('public/catalogo.json', 'utf8'));
    const m = completarMarca(real.marca);
    for (const caminho of [m.logo, m.icone, m.favicon]) expect(existsSync(`public/${caminho}`), caminho).toBe(true);
  });
});

describe('identidade no painel', () => {
  it('valida nome e cores', () => {
    expect(marcaSemErros(errosDaMarca(MARCA_PADRAO))).toBe(true);
    const e = errosDaMarca({ ...MARCA_PADRAO, nome: '  ', corBarra: '#12', corDestaque: 'azul' });
    expect(Object.keys(e).sort()).toEqual(['corBarra', 'corDestaque', 'nome']);
  });

  it('normaliza a cor digitada', () => {
    expect(normalizarCor('C6F432')).toBe('#c6f432');
    expect(normalizarCor('#abc')).toBe('#aabbcc');
    expect(normalizarCor(' #17492F ')).toBe('#17492f');
  });

  it('refaz os ícones só quando logo, modo ou cor da barra mudam', () => {
    expect(precisaDeIcones(MARCA_PADRAO, { ...MARCA_PADRAO, nome: 'Outra' }, false)).toBe(false);
    expect(precisaDeIcones(MARCA_PADRAO, { ...MARCA_PADRAO, corDestaque: '#000000' }, false)).toBe(false);
    expect(precisaDeIcones(MARCA_PADRAO, { ...MARCA_PADRAO, corBarra: '#000000' }, false)).toBe(true);
    expect(precisaDeIcones(MARCA_PADRAO, { ...MARCA_PADRAO, logoCores: 'original' }, false)).toBe(true);
    expect(precisaDeIcones(MARCA_PADRAO, MARCA_PADRAO, true)).toBe(true);
  });

  it('só apaga arquivos enviados pelo painel', () => {
    expect(arquivoDaMarca('logo.svg')).toBe(false);
    expect(arquivoDaMarca('favicon.png')).toBe(false);
    expect(arquivoDaMarca(caminhoDaMarca('logo', 'svg', 'abc'))).toBe(true);
    expect(caminhoDaMarca('icone', 'png', 'abc')).toBe('marca/icone-abc.png');
  });

  it('gravar a marca mantém o resto do arquivo', () => {
    const arquivo: ArquivoCatalogo = { categorias: [{ nome: 'Kids', produtos: [] }], banners: [], loja: { instagram: 'x' } };
    const novo = aplicarMarcaNoArquivo(arquivo, { ...MARCA_PADRAO, nome: 'Outra' });
    expect(novo.categorias).toBe(arquivo.categorias);
    expect(novo.loja).toBe(arquivo.loja);
    expect(mesmaMarca(novo.marca, arquivo.marca)).toBe(false);
    expect(mesmaMarca(undefined, MARCA_PADRAO)).toBe(true);
  });
});
