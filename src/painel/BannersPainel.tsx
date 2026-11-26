import { ArrowDown, ArrowLeft, ArrowUp, Copy, DownloadSimple, Info, Plus, Trash, UploadSimple } from '@phosphor-icons/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Botao } from '../components/Botoes';
import { ArteBanner } from '../components/ArteBanner';
import type { ArquivoCatalogo } from '../lib/catalogo';
import { alturaDoBanner, BANNER, destinoDisponivel, ehCategoriaDeBrindes, nomeDoDestino, novoId, type Banner, type TelaBanner } from '../lib/loja';
import { CAMPO, ROTULO } from './Acesso';
import { bannerVazio, errosDoBanner, promptDoBanner, type ErrosDoBanner } from './banners';
import { Aviso, Bloco, campo, Interruptor, type FotoNova } from './Ficha';
import { carregarImagem, prepararBanner } from './foto';
import { ErroPainel } from './github';

// Banner em escala, do jeito que aparece numa tela da largura pedida (375 celular, 1440 computador).
function Previa({ banner, url, novas, tela }: { banner: Banner; url: (caminho: string) => string | null; novas: Partial<Record<TelaBanner, string>>; tela: TelaBanner }) {
  const largura = tela === 'celular' ? 375 : 1440;
  const caixa = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const altura = alturaDoBanner(largura);
  useLayoutEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const medir = () => setEscala(Math.min(1, el.clientWidth / largura));
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, [largura]);
  return (
    <div ref={caixa} className="w-full">
      <div className="relative overflow-hidden rounded-xl ring-1 ring-linha" style={{ height: altura * escala, width: largura * escala }}>
        <div className="@container absolute left-0 top-0 origin-top-left" style={{ width: largura, transform: `scale(${escala})` }}>
          <ArteBanner banner={banner} url={url} novas={novas} tela={tela} link={false} />
        </div>
      </div>
    </div>
  );
}

const TONS = {
  noAr: 'bg-acento/25 text-acento-escuro',
  pausado: 'bg-superficie-2 text-suave',
  alerta: 'bg-amber-100 text-amber-900',
};
function Etiqueta({ tom, children }: { tom: keyof typeof TONS; children: ReactNode }) {
  return <span className={`rounded-full px-2 py-0.5 text-[12px] font-semibold leading-tight ${TONS[tom]}`}>{children}</span>;
}

type PropsLista = {
  arquivo: ArquivoCatalogo;
  urlImagem: (caminho: string) => string | null;
  abrir: (id: string | null) => void;
  mover: (id: string, direcao: -1 | 1) => Promise<void>;
};

export function ListaBanners({ arquivo, urlImagem, abrir, mover }: PropsLista) {
  const banners = arquivo.banners ?? [];
  const [movendo, setMovendo] = useState(false);
  const noAr = banners.filter((b) => b.ativo && (b.imagem || b.imagemCelular) && destinoDisponivel(b.destino, arquivo.categorias)).length;

  const trocar = async (id: string, direcao: -1 | 1) => {
    setMovendo(true);
    try {
      await mover(id, direcao);
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : 'Não foi possível mudar a ordem.');
    } finally {
      setMovendo(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-10 pt-4 md:px-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="titulo text-[24px] md:text-[30px]">Banners</h1>
          <p className="mt-1 text-[14px] text-suave">{noAr} no ar, na ordem do carrossel do início.</p>
        </div>
        <button type="button" onClick={() => abrir(null)} className="inline-flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full bg-acento px-6 text-[16px] font-semibold text-sobre-acento">
          <Plus size={18} weight="bold" /> Novo banner
        </button>
      </div>

      {banners.length === 0 ? (
        <p className="mt-10 text-center text-[15px] text-suave">Nenhum banner. O início do site fica sem destaque no topo.</p>
      ) : (
        <ol className="mt-4 space-y-2">
          {banners.map((b, i) => {
            const semPecas = !destinoDisponivel(b.destino, arquivo.categorias);
            return (
              <li key={b.id} className="flex items-center gap-2 rounded-2xl bg-superficie p-2 ring-1 ring-linha">
                <button type="button" onClick={() => abrir(b.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="@container block w-[120px] shrink-0 overflow-hidden rounded-xl md:w-[168px]">
                    <ArteBanner banner={b} url={urlImagem} tela="computador" link={false} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">Leva para {nomeDoDestino(b.destino) || '...'}</span>
                    <span className="mt-1.5 flex flex-wrap gap-1">
                      {b.ativo ? <Etiqueta tom="noAr">No ar</Etiqueta> : <Etiqueta tom="pausado">Pausado</Etiqueta>}
                      {b.ativo && semPecas && <Etiqueta tom="alerta">Categoria vazia</Etiqueta>}
                      {(!b.imagem || !b.imagemCelular) && <Etiqueta tom="alerta">{!b.imagem && !b.imagemCelular ? 'Sem imagem' : !b.imagem ? 'Falta a do computador' : 'Falta a do celular'}</Etiqueta>}
                    </span>
                  </span>
                </button>
                <span className="flex shrink-0 flex-col">
                  <button type="button" onClick={() => trocar(b.id, -1)} disabled={movendo || i === 0} aria-label={`Subir o banner ${i + 1}`} className="grid size-11 place-items-center rounded-full disabled:opacity-25"><ArrowUp size={18} /></button>
                  <button type="button" onClick={() => trocar(b.id, 1)} disabled={movendo || i === banners.length - 1} aria-label={`Descer o banner ${i + 1}`} className="grid size-11 place-items-center rounded-full disabled:opacity-25"><ArrowDown size={18} /></button>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}

export type PedidoBanner = { original: Banner | null; banner: Banner; artes: Partial<Record<TelaBanner, string>> };

type PropsFicha = {
  inicial: Banner | null;
  arquivo: ArquivoCatalogo;
  urlImagem: (caminho: string) => string | null;
  salvar: (pedido: PedidoBanner) => Promise<void>;
  apagar: (original: Banner) => Promise<void>;
  voltar: () => void;
  recarregar: () => void;
  avisarAlterado: (alterado: boolean) => void;
};

const NOMES: Record<TelaBanner, string> = { computador: 'Computador', celular: 'Celular' };
const TELAS: TelaBanner[] = ['computador', 'celular'];

export function FichaBanner({ inicial, arquivo, urlImagem, salvar, apagar, voltar, recarregar, avisarAlterado }: PropsFicha) {
  const [b, setB] = useState<Banner>(() => ({ ...bannerVazio(novoId('banner')), ...inicial }));
  const [artes, setArtes] = useState<Partial<Record<TelaBanner, FotoNova>>>({});
  const [erros, setErros] = useState<string[]>([]);
  const [conflito, setConflito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [baixando, setBaixando] = useState<TelaBanner | null>(null);
  const [tentou, setTentou] = useState(false);
  const [promptManual, setPromptManual] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [tela, setTela] = useState<TelaBanner>(() => (matchMedia('(min-width: 768px)').matches ? 'computador' : 'celular'));
  const urlsAbertas = useRef<string[]>([]);
  useEffect(() => () => urlsAbertas.current.forEach((u) => URL.revokeObjectURL(u)), []);

  const mudar = <K extends keyof Banner>(chave: K, valor: Banner[K]) => setB((atual) => ({ ...atual, [chave]: valor }));
  const limpo = (x: Banner): Banner => ({ ...bannerVazio(x.id), ...x, observacoes: x.observacoes?.trim() ?? '' });
  const alterado = !!artes.computador || !!artes.celular || JSON.stringify(limpo(b)) !== JSON.stringify(limpo(inicial ?? bannerVazio(b.id)));
  useEffect(() => avisarAlterado(alterado), [alterado, avisarAlterado]);

  const tem = { computador: !!artes.computador || !!b.imagem, celular: !!artes.celular || !!b.imagemCelular };
  const ec: ErrosDoBanner = tentou ? errosDoBanner(b, tem) : {};
  const novas = { computador: artes.computador?.url, celular: artes.celular?.url };
  const prompt = promptDoBanner(b.observacoes ?? '');

  // Destinos: todas as peças, brindes e cada categoria comum (vazia avisa que o banner não aparece).
  const destinos = useMemo(() => [
    { valor: '#produtos', nome: nomeDoDestino('#produtos') },
    { valor: '#brindes', nome: nomeDoDestino('#brindes') },
    ...arquivo.categorias.filter((c) => !ehCategoriaDeBrindes(c.nome)).map((c) => ({ valor: `#categoria/${encodeURIComponent(c.nome)}`, nome: c.produtos.length ? c.nome : `${c.nome} (vazia)` })),
  ], [arquivo]);

  const escolherArte = (qual: TelaBanner) => async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivoImagem = e.target.files?.[0];
    e.target.value = '';
    if (!arquivoImagem) return;
    const url = URL.createObjectURL(arquivoImagem);
    try {
      const img = await carregarImagem(url);
      urlsAbertas.current.push(url);
      setArtes((a) => ({ ...a, [qual]: { url, img, x: 50, y: 50 } }));
      setTela(qual);
      setErros([]);
    } catch (falha) {
      URL.revokeObjectURL(url);
      setErros([(falha as Error).message]);
    }
  };

  // Entrega o arquivo que está no site, como está.
  const baixar = async (qual: TelaBanner) => {
    const caminho = inicial ? (qual === 'celular' ? inicial.imagemCelular : inicial.imagem) : '';
    const url = caminho ? urlImagem(caminho) : null;
    if (!url || !inicial) return;
    setBaixando(qual);
    try {
      const resposta = await fetch(url);
      if (!resposta.ok) throw new Error(String(resposta.status));
      const endereco = URL.createObjectURL(await resposta.blob());
      const link = document.createElement('a');
      link.href = endereco;
      link.download = `banner-${(nomeDoDestino(inicial.destino) || inicial.id).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${qual}.jpg`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(endereco), 30_000);
    } catch {
      toast.error('Não foi possível baixar. Se o banner acabou de ser salvo, espere 1 a 2 minutos e tente de novo.');
    } finally {
      setBaixando(null);
    }
  };

  const copiarPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setPromptManual(false);
      toast.success('Prompt copiado. Cole na IA e, se quiser, anexe a foto de uma peça.');
    } catch {
      setPromptManual(true);
    }
  };

  const tratarFalha = (falha: unknown) => {
    if (falha instanceof ErroPainel && falha.tipo === 'conflito') setConflito(true);
    setErros([falha instanceof Error ? falha.message : 'Não foi possível salvar. Tente de novo.']);
  };

  const enviar = async () => {
    setTentou(true);
    setErros([]);
    setConflito(false);
    const problemas = errosDoBanner(b, tem);
    const alvo = problemas.computador ? 'banner-computador' : problemas.celular ? 'banner-celular' : problemas.destino ? 'banner-destino' : null;
    if (alvo) {
      const el = document.getElementById(alvo);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    setOcupado(true);
    try {
      const prontas: PedidoBanner['artes'] = {};
      for (const qual of TELAS) {
        const arte = artes[qual];
        if (arte) prontas[qual] = await prepararBanner(arte.img, arte.x, arte.y, qual);
      }
      await salvar({ original: inicial, banner: limpo(b), artes: prontas });
    } catch (falha) {
      tratarFalha(falha);
      setOcupado(false);
    }
  };

  const tocarApagar = async () => {
    if (!inicial) return;
    if (!confirmarApagar) return setConfirmarApagar(true);
    setOcupado(true);
    try {
      await apagar(inicial);
    } catch (falha) {
      tratarFalha(falha);
      setOcupado(false);
    }
  };

  const botaoContorno = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-superficie px-4 text-[15px] font-semibold ring-1 ring-texto/20 disabled:opacity-50';

  // Um campo de envio por tela, com o aviso de imagem pequena ou de outra proporção.
  const campoImagem = (qual: TelaBanner) => {
    const medida = BANNER[qual];
    const arte = artes[qual];
    const erro = ec[qual];
    const atual = qual === 'celular' ? b.imagemCelular : b.imagem;
    const proporcao = arte ? arte.img.naturalWidth / arte.img.naturalHeight : 0;
    const outraProporcao = !!arte && Math.abs(proporcao - medida.largura / medida.altura) > 0.02;
    const pequena = !!arte && arte.img.naturalWidth < medida.largura * 0.6;
    return (
      <div key={qual}>
        <p className={ROTULO}>{NOMES[qual]}</p>
        <label id={`banner-${qual}`} tabIndex={-1} className={`mt-1.5 flex min-h-[80px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed px-4 py-3 text-center ${erro ? 'border-red-600 bg-red-50' : 'border-linha bg-superficie-2/50'}`}>
          <span className="inline-flex items-center gap-2 text-[16px] font-semibold"><UploadSimple size={20} /> {arte || atual ? 'Trocar imagem' : 'Enviar imagem'}</span>
          <span className="text-[13px] text-suave">{medida.largura} × {medida.altura} px</span>
          <input type="file" accept="image/*" className="sr-only" onChange={escolherArte(qual)} />
        </label>
        <Aviso texto={erro} />
        {pequena && <p className="mt-1.5 text-[13px] font-medium text-amber-900">Imagem pequena ({arte!.img.naturalWidth} px de largura): pode ficar borrada.</p>}
        {outraProporcao && <p className="mt-1.5 text-[13px] font-medium text-amber-900">Medida diferente: vai ser cortada no meio para {medida.largura} × {medida.altura}. Confira na prévia.</p>}
        {atual && !arte && (
          <button type="button" onClick={() => baixar(qual)} disabled={baixando === qual} className={`${botaoContorno} mt-2 w-full`}>
            <DownloadSimple size={20} /> {baixando === qual ? 'Baixando...' : 'Baixar atual'}
          </button>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-2 md:px-6">
      <button type="button" onClick={voltar} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full pl-2 pr-4 text-[16px] font-medium">
        <ArrowLeft size={22} /> Voltar
      </button>
      <div className="mt-1 flex items-center justify-between gap-3">
        <h1 className="titulo min-w-0 text-[26px] md:text-[30px]">{inicial ? `Banner de ${nomeDoDestino(inicial.destino) || '...'}` : 'Novo banner'}</h1>
        {inicial && (
          <button type="button" onClick={tocarApagar} disabled={ocupado} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium text-red-700 disabled:opacity-50">
            <Trash size={18} /> {confirmarApagar ? 'Toque de novo' : 'Apagar'}
          </button>
        )}
      </div>

      {/* Prévia grande no topo, uma tela por vez */}
      <section className="mt-4 rounded-2xl bg-superficie p-4 ring-1 ring-linha">
        <div role="tablist" aria-label="Prévia" className="mb-4 inline-flex rounded-full bg-superficie-2 p-1">
          {TELAS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tela === t} onClick={() => setTela(t)} className={`min-h-10 rounded-full px-4 text-[15px] font-semibold ${tela === t ? 'bg-superficie shadow-sm ring-1 ring-linha' : 'text-suave'}`}>
              {NOMES[t]}
            </button>
          ))}
        </div>
        {tela === 'computador'
          ? <Previa banner={b} url={urlImagem} novas={novas} tela="computador" />
          : <div className="mx-auto max-w-[375px]"><Previa banner={b} url={urlImagem} novas={novas} tela="celular" /></div>}
      </section>

      <div className="mt-3 grid gap-3 md:mt-4 md:grid-cols-2 md:gap-4">
        <Bloco titulo="Imagens">
          <div className="space-y-4">{TELAS.map(campoImagem)}</div>
          <div className="mt-4 flex gap-2.5 rounded-xl bg-superficie-2 p-3 text-[13px] leading-snug">
            <Info size={18} className="mt-px shrink-0" />
            <p>
              No computador, telas menores cortam as laterais: deixe textos e produtos na faixa central ({BANNER.computador.faixaSegura} px de largura).
              No celular a imagem aparece inteira; use letras grandes.
            </p>
          </div>
        </Bloco>

        <Bloco titulo="Ao tocar no banner">
          <label className={ROTULO}>Leva para
            <select id="banner-destino" className={`${campo(ec.destino)} mt-1.5 block font-normal`} value={b.destino} onChange={(e) => mudar('destino', e.target.value)} aria-invalid={!!ec.destino}>
              <option value="" disabled hidden>Escolha onde o banner leva</option>
              {destinos.map((d) => <option key={d.valor} value={d.valor}>{d.nome}</option>)}
            </select>
          </label>
          <Aviso texto={ec.destino} />
          {b.destino && !destinoDisponivel(b.destino, arquivo.categorias) && <p className="mt-1.5 text-[13px] text-suave">Sem peças lá agora: o banner fica escondido até a categoria ter peças.</p>}
          <div className="mt-5 border-t border-linha pt-4">
            <Interruptor rotulo="No ar" ajuda="Desligado, o banner sai do site e fica guardado aqui." ligado={b.ativo} mudar={(v) => mudar('ativo', v)} />
          </div>
        </Bloco>
      </div>

      <div className="mt-3 md:mt-4">
        <Bloco titulo="Criar com IA">
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:gap-3">
            <label className={`${ROTULO} min-w-0 flex-1`}>Observações para a IA
              <textarea className={`${CAMPO} mt-1.5 h-24 py-3 font-normal`} value={b.observacoes ?? ''} onChange={(e) => mudar('observacoes', e.target.value)} placeholder="Ex.: Dia das Mães. Título: Presente que dura. Botão: Ver presentes. Mostrar o vaso da foto em tons de rosa." />
            </label>
            <button type="button" onClick={copiarPrompt} className={`${botaoContorno} w-full md:w-auto md:shrink-0 md:px-6`}><Copy size={20} /> Copiar prompt</button>
          </div>
          {promptManual && (
            <label className={`${ROTULO} mt-3`}>Copie o texto abaixo
              <textarea readOnly value={prompt} onFocus={(e) => e.currentTarget.select()} className={`${CAMPO} mt-1.5 h-40 py-3 text-[14px] font-normal`} />
            </label>
          )}
        </Bloco>
      </div>

      <BarraSalvar erros={erros} conflito={conflito} recarregar={recarregar} ocupado={ocupado} alterado={alterado} salvar={enviar} />
    </main>
  );
}

export function BarraSalvar({ erros, conflito, recarregar, ocupado, alterado, salvar }: { erros: string[]; conflito: boolean; recarregar: () => void; ocupado: boolean; alterado: boolean; salvar: () => void }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-linha bg-fundo px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:px-0">
      <div className="mx-auto max-w-5xl md:px-6">
        {erros.length > 0 && (
          <div role="alert" className="mb-2 text-[14px] font-medium leading-snug text-red-700">
            {erros.map((e) => <p key={e}>{e}</p>)}
            {conflito && <button type="button" onClick={recarregar} className="mt-1 min-h-11 font-semibold underline">Recarregar</button>}
          </div>
        )}
        <div className="md:flex md:justify-end">
          <Botao type="button" className="w-full disabled:opacity-50 md:w-72" onClick={salvar} disabled={ocupado || !alterado}>
            {ocupado ? 'Salvando...' : alterado ? 'Salvar no site' : 'Nenhuma alteração'}
          </Botao>
        </div>
      </div>
    </div>
  );
}
