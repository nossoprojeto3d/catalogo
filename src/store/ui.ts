import { create } from 'zustand';
import type { Categoria, CatalogoCarregado, Produto } from '../lib/catalogo';
import type { Banner } from '../lib/loja';

export type Pagina =
  | { tipo: 'inicio' }
  | { tipo: 'produtos'; categoria?: string }
  | { tipo: 'brindes' };

type Estado = {
  categorias: Categoria[];
  banners: Banner[];
  status: 'carregando' | 'pronto' | 'erro';
  // A loja foi bloqueada pelo administrador: o site mostra só o aviso de indisponível.
  bloqueada: boolean;
  pagina: Pagina;
  produtoAberto: Produto | null;
  // De onde a peça foi aberta (só para a medição): queridinhos, categoria, todas, brindes, busca, veja_tambem ou link.
  origemProduto: string;
  compraRapida: Produto | null;
  listaAberta: boolean;
  buscaAberta: boolean;
  menuAberto: boolean;
  setCatalogo: (catalogo: CatalogoCarregado) => void;
  setErro: () => void;
  setPagina: (p: Pagina) => void;
  abrirProduto: (p: Produto | null, origem?: string) => void;
  setCompraRapida: (p: Produto | null) => void;
  setListaAberta: (v: boolean) => void;
  setBuscaAberta: (v: boolean) => void;
  setMenuAberto: (v: boolean) => void;
};

export const useUI = create<Estado>((set) => ({
  categorias: [],
  banners: [],
  status: 'carregando',
  bloqueada: false,
  pagina: { tipo: 'inicio' },
  produtoAberto: null,
  origemProduto: 'link',
  compraRapida: null,
  listaAberta: false,
  buscaAberta: false,
  menuAberto: false,
  setCatalogo: ({ categorias, banners, bloqueada = false }) => set({ categorias, banners, bloqueada, status: 'pronto' }),
  setErro: () => set({ status: 'erro' }),
  setPagina: (pagina) => set({ pagina }),
  abrirProduto: (produtoAberto, origemProduto = 'link') => set({ produtoAberto, origemProduto }),
  setCompraRapida: (compraRapida) => set({ compraRapida }),
  setListaAberta: (listaAberta) => set({ listaAberta }),
  setBuscaAberta: (buscaAberta) => set({ buscaAberta }),
  setMenuAberto: (menuAberto) => set({ menuAberto }),
}));

export const useAlgumPainelAberto = () =>
  useUI((s) => !!s.produtoAberto || !!s.compraRapida || s.listaAberta || s.buscaAberta || s.menuAberto);
