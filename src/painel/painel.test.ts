import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { categoriasDoArquivo, montarCategoria, type ArquivoCatalogo, type Peca } from '../lib/catalogo';
import { alturaDoBanner, completarBanner, completarLoja, LOJA_PADRAO, type Banner } from '../lib/loja';
import { aplicarBanner, aplicarLoja, bannerSemErros, bannerVazio, descreverBanner, errosDaLoja, errosDoBanner, limparBanner, lojaSemErros, moverBanner, removerBanner } from './banners';
import { promptDaFoto } from './promptFoto';
import { acharPeca, aplicarPeca, descreverMudanca, errosDaPeca, gerarCodigo, mesmaPeca, normalizarPreco, removerPeca, ehPecaDeExemplo, tirarExemplos } from './pecas';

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

  it('banners completos, com foto existente, destino válido e sem id repetido', () => {
    const banners = (real.banners ?? []).map(completarBanner);
    expect(new Set(banners.map((b) => b.id)).size).toBe(banners.length);
    for (const b of banners) {
      expect(b.destino, b.id).toMatch(/^#(produtos|brindes|categoria\/.+)$/);
      expect(bannerSemErros(errosDoBanner(b)), b.id).toBe(true);
      for (const codigo of b.fotos) expect(existsSync(`public/imagens/${codigo}.jpg`), `foto de ${b.id}: ${codigo}`).toBe(true);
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
  const banner = (id: string, extra: Partial<Banner> = {}): Banner => ({ ...bannerVazio(id), titulo: 'T', destino: '#produtos', fotos: ['KID-02'], ...extra });
  const comBanners: ArquivoCatalogo = { ...arquivo, banners: [banner('a'), banner('b'), banner('c')], loja: LOJA_PADRAO };

  it('salvar ou apagar uma peça mantém banners e loja', () => {
    const depois = removerPeca(aplicarPeca(comBanners, peca('KID-99'), 'Kids'), 'KID-02');
    expect(depois.banners).toEqual(comBanners.banners);
    expect(depois.loja).toEqual(comBanners.loja);
  });

  it('cria, altera, muda a ordem e apaga sem mexer no original', () => {
    const novo = aplicarBanner(comBanners, banner('d'));
    expect(novo.banners?.map((b) => b.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(aplicarBanner(novo, banner('b', { destino: '#brindes' })).banners?.[1].destino).toBe('#brindes');
    expect(moverBanner(comBanners, 'b', -1).banners?.map((b) => b.id)).toEqual(['b', 'a', 'c']);
    expect(moverBanner(comBanners, 'a', -1)).toBe(comBanners);
    expect(removerBanner(comBanners, 'c').banners?.map((b) => b.id)).toEqual(['a', 'b']);
    expect(comBanners.banners?.map((b) => b.id)).toEqual(['a', 'b', 'c']);
  });

  it('avisa o que falta no banner', () => {
    const vazio = bannerVazio('x');
    expect(Object.keys(errosDoBanner({ ...vazio, botao: '' })).sort()).toEqual(['botao', 'destino', 'fotos', 'titulo']);
    expect(errosDoBanner(banner('a'))).toEqual({});
    expect(errosDoBanner(banner('a', { modelo: 'dupla' })).fotos).toBe('Escolha a segunda foto.');
    expect(errosDoBanner(banner('a', { modelo: 'dupla', fotos: [] })).fotos).toBe('Escolha as duas fotos.');
    expect(errosDoBanner(banner('a', { fundo: 'verde' })).fundo).toBeTruthy();
  });

  it('guarda só as fotos que o modelo usa e tira espaços', () => {
    const b = limparBanner(banner('a', { modelo: 'cartao', fotos: ['A', 'B'], titulo: ' Oi ' }));
    expect(b.fotos).toEqual(['A']);
    expect(b.titulo).toBe('Oi');
  });

  it('banner de arquivo antigo ou incompleto não quebra a tela', () => {
    const b = completarBanner({ id: 'velho', imagem: 'banners/x.jpg' } as never);
    expect(b.modelo).toBe('arco');
    expect(b.fotos).toEqual([]);
    expect(b.fundo).toBe('#17492f');
  });

  it('a altura do banner é a de antes: 232 no celular, 420 no computador', () => {
    expect(alturaDoBanner(375)).toBe(232);
    expect(alturaDoBanner(1440)).toBe(420);
  });

  it('descreve a mudança no histórico', () => {
    expect(descreverBanner(null, banner('a'), 'Thai')).toBe('Criar banner para Para você (todas as peças) pelo painel (Thai)');
    expect(descreverBanner(banner('a'), banner('a', { ativo: false }), 'Thai')).toBe('Pausar o banner de Para você (todas as peças) pelo painel (Thai)');
    expect(descreverBanner(banner('a'), banner('a', { titulo: 'Outro' }), 'Thai')).toBe('Alterar o banner de Para você (todas as peças) pelo painel (Thai)');
  });

  it('confere a loja antes de salvar', () => {
    expect(lojaSemErros(errosDaLoja(LOJA_PADRAO))).toBe(true);
    const erros = errosDaLoja({ ...LOJA_PADRAO, whatsapp: '62993152843', combos: [{ quantidade: 10, desconto: 5 }, { quantidade: 10, desconto: 9 }] });
    expect(erros.whatsapp).toBeTruthy();
    expect(erros.combos).toBe('Dois combos com a mesma quantidade.');
    expect(aplicarLoja(arquivo, LOJA_PADRAO).categorias).toBe(arquivo.categorias);
  });
});

describe('demonstração antiga', () => {
  it('troca banners salvos sem modelo pelos do arquivo e mantém o resto', async () => {
    const { atualizarDemo } = await import('../lib/catalogo');
    const original = { categorias: [], banners: [{ id: 'natal', modelo: 'arco' }] } as never;
    const antigo = { categorias: [{ nome: 'X', produtos: [] }], banners: [{ id: 'natal', desktop: 'a.jpg' }] } as never;
    const novo = atualizarDemo(antigo, original);
    expect(novo.banners).toEqual([{ id: 'natal', modelo: 'arco' }]);
    expect(novo.categorias).toHaveLength(1);
    const atual = { categorias: [], banners: [{ id: 'fe', modelo: 'cartao' }] } as never;
    expect(atualizarDemo(atual, original)).toBe(atual);
  });
});

describe('peças de exemplo do modelo', () => {
  const pc = (codigo: string, nome: string) => ({ codigo, nome, descricao: '', preco: '10,00', foto: '', cores: [], combos: {}, maisVendido: null, esgotado: false });
  it('saem com as categorias que só tinham exemplo', () => {
    const arquivo = { categorias: [
      { nome: 'Produtos', produtos: [pc('EX-01', 'Produto de exemplo')] },
      { nome: 'Brindes', produtos: [pc('EX-02', 'Brinde de exemplo')] },
      { nome: 'Times', produtos: [pc('TIM-01', 'Mascote')] },
    ] } as unknown as ArquivoCatalogo;
    const r = tirarExemplos(arquivo);
    expect(r.codigos).toEqual(['EX-01', 'EX-02']);
    expect(r.arquivo.categorias.map((c) => c.nome)).toEqual(['Times']);
  });
  it('não mexe em peça de verdade com código EX', () => {
    expect(ehPecaDeExemplo({ codigo: 'EX-03', nome: 'Expositor' })).toBe(false);
    const arquivo = { categorias: [{ nome: 'Times', produtos: [pc('TIM-01', 'Mascote')] }] } as unknown as ArquivoCatalogo;
    expect(tirarExemplos(arquivo).arquivo).toBe(arquivo);
  });
});

describe('loja que vende só peças', () => {
  it('sem o campo, continua vendendo brindes; desligado, a categoria de brindes vira comum', async () => {
    const { definirLoja, ehCategoriaDeBrindes, destinoDisponivel } = await import('../lib/loja');
    expect(completarLoja({}).vendeBrindes).toBe(true);
    definirLoja({ vendeBrindes: false, categoriasBrindes: ['Brindes'] });
    expect(ehCategoriaDeBrindes('Brindes')).toBe(false);
    expect(destinoDisponivel('#brindes', [{ nome: 'Brindes', produtos: [1] }])).toBe(false);
    definirLoja({ categoriasBrindes: ['Brindes'] });
    expect(ehCategoriaDeBrindes('Brindes')).toBe(true);
    definirLoja(null);
  });
});

describe('cores rápidas do banner', () => {
  it('traz as da marca e até 4 fundos usados, sem repetir', async () => {
    const { coresSugeridas } = await import('./banners');
    const fundo = (f: string) => ({ ...bannerVazio(f), fundo: f });
    const r = coresSugeridas({ categorias: [], marca: { corBarra: '#FFFFFF', corDestaque: '#ff6a00' }, banners: ['#ffffff', '#111111', '#111111', '#222222', '#333333', '#444444', '#555555'].map(fundo) } as unknown as ArquivoCatalogo);
    expect(r.marca.map((c) => c.cor)).toEqual(['#ffffff', '#ff6a00']);
    expect(r.usadas).toEqual(['#111111', '#222222', '#333333', '#444444']);
  });
});

describe('renomear categorias', () => {
  it('leva junto peças, banners, categoria de brindes e avisos', async () => {
    const { renomearCategorias } = await import('./banners');
    const arquivo = {
      categorias: [{ nome: 'ORGANIZADORES', produtos: [{ codigo: 'ORG-01' }] }, { nome: 'Brindes', produtos: [] }],
      banners: [{ ...bannerVazio('a'), destino: '#categoria/ORGANIZADORES' }, { ...bannerVazio('b'), destino: '#produtos' }],
      loja: { categoriasBrindes: ['Brindes'], avisos: [{ id: 'x', categoria: 'ORGANIZADORES' }] },
    } as unknown as ArquivoCatalogo;
    const r = renomearCategorias(arquivo, { ORGANIZADORES: 'Organizadores', Brindes: 'Lembrancinhas de empresa' });
    expect(r.categorias.map((c) => c.nome)).toEqual(['Organizadores', 'Lembrancinhas de empresa']);
    expect(r.categorias[0].produtos).toHaveLength(1);
    expect(r.banners?.map((b) => b.destino)).toEqual(['#categoria/Organizadores', '#produtos']);
    expect(r.loja?.categoriasBrindes).toEqual(['Lembrancinhas de empresa']);
    expect(r.loja?.avisos?.[0].categoria).toBe('Organizadores');
  });
  it('não aceita nome vazio nem repetido (acento e maiúscula não contam)', async () => {
    const { errosDosNomes } = await import('./banners');
    expect(errosDosNomes(['Decoração', 'DECORACAO', '', 'Times'])).toEqual(['Já existe uma categoria com esse nome.', 'Já existe uma categoria com esse nome.', 'Escreva o nome da categoria.', undefined]);
  });
});
