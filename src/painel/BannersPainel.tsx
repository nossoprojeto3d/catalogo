import { ArrowDown, ArrowLeft, ArrowUp, MagnifyingGlass, Plus, Trash, X } from '@phosphor-icons/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { ArteBanner } from '../components/ArteBanner';
import { normalizar, type ArquivoCatalogo } from '../lib/catalogo';
import { alturaDoBanner, completarBanner, destinoDisponivel, ehCategoriaDeBrindes, FOTOS_DO_MODELO, loja, nomeDoDestino, novoId, type Banner, type ModeloBanner } from '../lib/loja';
import { ROTULO } from './estilos';
import { bannerSemErros, bannerVazio, coresSugeridas, errosDoBanner, limparBanner, type ErrosDoBanner } from './banners';
import { Aviso, campo, Interruptor } from './Ficha';
import { BotoesSalvar } from './BotoesSalvar';
import { ErroPainel } from './github';
import { CampoCor } from './IdentidadePainel';

type Tela = 'computador' | 'celular';

// Banner em escala, do jeito que aparece numa tela da largura pedida (375 celular, 1440 computador).
function Previa({ banner, foto, largura, arredondar = true }: { banner: Banner; foto: (codigo: string) => string | null; largura: number; arredondar?: boolean }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0);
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
      <div className={`relative overflow-hidden ${arredondar ? 'rounded-xl ring-1 ring-linha' : ''}`} style={{ height: altura * escala, width: largura * escala }}>
        <div className="@container absolute left-0 top-0 origin-top-left" style={{ width: largura, transform: `scale(${escala})` }}>
          <ArteBanner banner={banner} foto={foto} link={false} />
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
  foto: (codigo: string) => string | null;
  abrir: (id: string | null) => void;
  mover: (id: string, direcao: -1 | 1) => Promise<void>;
};

export function ListaBanners({ arquivo, foto, abrir, mover }: PropsLista) {
  const banners = (arquivo.banners ?? []).map(completarBanner);
  const [movendo, setMovendo] = useState(false);
  const noAr = banners.filter((b) => b.ativo && destinoDisponivel(b.destino, arquivo.categorias)).length;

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
                  <span className="block w-[120px] shrink-0 overflow-hidden rounded-xl md:w-[200px]">
                    <Previa banner={b} foto={foto} largura={1440} arredondar={false} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold">{b.titulo || 'Sem título'}</span>
                    <span className="block truncate text-[13px] text-suave">Leva para {nomeDoDestino(b.destino) || '...'}</span>
                    <span className="mt-1.5 flex flex-wrap gap-1">
                      {b.ativo ? <Etiqueta tom="noAr">No ar</Etiqueta> : <Etiqueta tom="pausado">Pausado</Etiqueta>}
                      {b.ativo && semPecas && <Etiqueta tom="alerta">Categoria vazia</Etiqueta>}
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

export type PedidoBanner = { original: Banner | null; banner: Banner };

type PropsFicha = {
  inicial: Banner | null;
  arquivo: ArquivoCatalogo;
  foto: (codigo: string) => string | null;
  salvar: (pedido: PedidoBanner) => Promise<void>;
  apagar: (original: Banner) => Promise<void>;
  voltar: () => void;
  recarregar: () => void;
  avisarAlterado: (alterado: boolean) => void;
  // Volta ao último salvo (o Painel recria a ficha).
  descartar: () => void;
};

const MODELOS: { valor: ModeloBanner; nome: string }[] = [
  { valor: 'arco', nome: 'Arco' },
  { valor: 'cartao', nome: 'Cartão' },
  { valor: 'dupla', nome: 'Dupla' },
];

export function FichaBanner({ inicial, arquivo, foto, salvar, apagar, voltar, recarregar, avisarAlterado, descartar }: PropsFicha) {
  const [b, setB] = useState<Banner>(() => (inicial ? completarBanner(inicial) : bannerVazio(novoId('banner'))));
  const [erros, setErros] = useState<string[]>([]);
  const [conflito, setConflito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [escolhendo, setEscolhendo] = useState<number | null>(null);
  const [tela, setTela] = useState<Tela>(() => (matchMedia('(min-width: 768px)').matches ? 'computador' : 'celular'));

  const mudar = <K extends keyof Banner>(chave: K, valor: Banner[K]) => setB((atual) => ({ ...atual, [chave]: valor }));
  const original = inicial ? completarBanner(inicial) : bannerVazio(b.id);
  const alterado = JSON.stringify(limparBanner(b)) !== JSON.stringify(limparBanner(original));
  useEffect(() => avisarAlterado(alterado), [alterado, avisarAlterado]);
  const ec: ErrosDoBanner = tentou ? errosDoBanner(b) : {};
  const quantasFotos = FOTOS_DO_MODELO[b.modelo];

  // Destinos: todas as peças, brindes e cada categoria comum (vazia avisa que o banner não aparece).
  const destinos = useMemo(() => [
    { valor: '#produtos', nome: nomeDoDestino('#produtos') },
    ...(loja().vendeBrindes ? [{ valor: '#brindes', nome: nomeDoDestino('#brindes') }] : []),
    ...arquivo.categorias.filter((c) => !ehCategoriaDeBrindes(c.nome)).map((c) => ({ valor: `#categoria/${encodeURIComponent(c.nome)}`, nome: c.produtos.length ? c.nome : `${c.nome} (vazia)` })),
  ], [arquivo]);

  const escolherFoto = (i: number, codigo: string) => {
    const fotos = [...b.fotos];
    fotos[i] = codigo;
    mudar('fotos', fotos);
    setEscolhendo(null);
  };

  const tratarFalha = (falha: unknown) => {
    if (falha instanceof ErroPainel && falha.tipo === 'conflito') setConflito(true);
    setErros([falha instanceof Error ? falha.message : 'Não foi possível salvar. Tente de novo.']);
  };

  const enviar = async () => {
    setTentou(true);
    setErros([]);
    setConflito(false);
    const problemas = errosDoBanner(b);
    if (!bannerSemErros(problemas)) {
      const alvo = (['titulo', 'botao', 'fotos', 'fundo', 'destino'] as const).find((k) => problemas[k]);
      const el = document.getElementById(`banner-${alvo}`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    setOcupado(true);
    try {
      await salvar({ original: inicial, banner: limparBanner(b) });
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

  const texto = (id: 'titulo' | 'texto' | 'botao', rotulo: string, ajuda?: string) => (
    <div>
      <label className={ROTULO}>{rotulo}
        {ajuda && <span className="ml-1.5 text-[13px] font-normal text-suave">{ajuda}</span>}
        <input id={`banner-${id}`} className={`${campo(ec[id as keyof ErrosDoBanner])} mt-1.5 font-normal`} value={b[id]} maxLength={id === 'texto' ? 80 : 40} onChange={(e) => mudar(id, e.target.value)} aria-invalid={!!ec[id as keyof ErrosDoBanner]} />
      </label>
      <Aviso texto={ec[id as keyof ErrosDoBanner]} />
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-2 md:px-6">
      <button type="button" onClick={voltar} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full pl-2 pr-4 text-[16px] font-medium">
        <ArrowLeft size={22} /> Voltar
      </button>
      <div className="mt-1 flex items-center justify-between gap-3">
        <h1 className="titulo min-w-0 text-[26px] md:text-[30px]">{inicial ? 'Editar banner' : 'Novo banner'}</h1>
        {inicial && (
          <button type="button" onClick={tocarApagar} disabled={ocupado} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium text-red-700 disabled:opacity-50">
            <Trash size={18} /> {confirmarApagar ? 'Toque de novo' : 'Apagar'}
          </button>
        )}
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] lg:items-start lg:gap-4">
        {/* Prévia: no celular fica em cima; no computador, fixa à direita */}
        <section className="min-w-0 rounded-2xl bg-superficie p-4 ring-1 ring-linha lg:sticky lg:top-3 lg:order-2">
          <div role="tablist" aria-label="Prévia" className="mb-4 inline-flex rounded-full bg-superficie-2 p-1">
            {(['computador', 'celular'] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tela === t} onClick={() => setTela(t)} className={`min-h-10 rounded-full px-4 text-[15px] font-semibold ${tela === t ? 'bg-superficie shadow-sm ring-1 ring-linha' : 'text-suave'}`}>
                {t === 'computador' ? 'Computador' : 'Celular'}
              </button>
            ))}
          </div>
          {tela === 'computador'
            ? <Previa banner={b} foto={foto} largura={1440} />
            : <div className="mx-auto max-w-[375px]"><Previa banner={b} foto={foto} largura={375} /></div>}
        </section>

        <div className="min-w-0 divide-y divide-linha rounded-2xl bg-superficie px-4 ring-1 ring-linha lg:order-1">
          <div className="py-5">
            <p className={ROTULO}>Modelo</p>
            <div role="radiogroup" aria-label="Modelo" className="mt-1.5 grid grid-cols-3 gap-2">
              {MODELOS.map((m) => (
                <button key={m.valor} type="button" role="radio" aria-checked={b.modelo === m.valor} onClick={() => mudar('modelo', m.valor)} className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl px-2 text-[14px] font-semibold ring-1 ${b.modelo === m.valor ? 'bg-acento/15 ring-2 ring-acento-escuro' : 'ring-linha'}`}>
                  <DesenhoModelo modelo={m.valor} />
                  {m.nome}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 py-5">
            {texto('titulo', 'Título')}
            {texto('texto', 'Frase', 'só no computador')}
            {texto('botao', 'Nome do botão')}
          </div>

          <div className="py-5">
            <p id="banner-fotos" tabIndex={-1} className={ROTULO}>{quantasFotos === 1 ? 'Foto' : 'Fotos'}</p>
            <div className={`mt-1.5 grid gap-2 ${quantasFotos === 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {Array.from({ length: quantasFotos }, (_, i) => {
                const codigo = b.fotos[i];
                const url = codigo ? foto(codigo) : null;
                return (
                  <button key={i} type="button" onClick={() => setEscolhendo(escolhendo === i ? null : i)} aria-expanded={escolhendo === i} className={`flex min-h-16 items-center gap-3 rounded-xl p-2 text-left ring-1 ${escolhendo === i ? 'ring-2 ring-acento-escuro' : ec.fotos && !codigo ? 'ring-red-600' : 'ring-linha'}`}>
                    <span className="size-12 shrink-0 overflow-hidden rounded-lg bg-superficie-2">{url && <img src={url} alt="" className="size-full object-cover" />}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-semibold">{codigo || 'Escolher peça'}</span>
                      <span className="block text-[13px] text-suave">{codigo ? 'Trocar' : 'Toque para escolher'}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <Aviso texto={ec.fotos} />
            {escolhendo !== null && <EscolherPeca arquivo={arquivo} foto={foto} escolhida={b.fotos[escolhendo]} escolher={(c) => escolherFoto(escolhendo, c)} fechar={() => setEscolhendo(null)} />}
          </div>

          <div className="py-5">
            <CampoCor id="banner-fundo" rotulo="Cor de fundo" ajuda="O texto e o botão mudam de cor sozinhos." valor={b.fundo} erro={ec.fundo} mudar={(v) => mudar('fundo', v)} />
            <CoresRapidas arquivo={arquivo} atual={b.fundo} escolher={(cor) => mudar('fundo', cor)} />
          </div>

          {/* Varal de Natal e estrelas saíram do painel em 29/11/2026 (eram só do Natal). Banner que já
              tem os enfeites continua com eles: os campos ficam no arquivo e o site ainda desenha. */}

          <div className="py-5">
            <label className={ROTULO}>Leva para
              <select id="banner-destino" className={`${campo(ec.destino)} mt-1.5 block font-normal`} value={b.destino} onChange={(e) => mudar('destino', e.target.value)} aria-invalid={!!ec.destino}>
                <option value="" disabled hidden>Escolha onde o banner leva</option>
                {destinos.map((d) => <option key={d.valor} value={d.valor}>{d.nome}</option>)}
              </select>
            </label>
            <Aviso texto={ec.destino} />
            {b.destino && !destinoDisponivel(b.destino, arquivo.categorias) && <p className="mt-1.5 text-[13px] text-suave">Sem peças lá agora: o banner fica escondido até a categoria ter peças.</p>}
          </div>

          <div className="py-4">
            <Interruptor rotulo="No ar" ajuda="Desligado, o banner sai do site e fica guardado aqui." ligado={b.ativo} mudar={(v) => mudar('ativo', v)} />
          </div>
        </div>
      </div>

      <BarraSalvar erros={erros} conflito={conflito} recarregar={recarregar} ocupado={ocupado} alterado={alterado} salvar={enviar} descartar={descartar} />
    </main>
  );
}

// Desenho pequeno de cada modelo, para reconhecer sem ler.
function DesenhoModelo({ modelo }: { modelo: ModeloBanner }) {
  return (
    <svg viewBox="0 0 48 24" aria-hidden className="h-6 w-12">
      <rect x="0.5" y="0.5" width="47" height="23" rx="3" fill="none" stroke="currentColor" strokeOpacity=".3" />
      <rect x="5" y="8" width="14" height="3" rx="1.5" fill="currentColor" />
      <rect x="5" y="14" width="9" height="3" rx="1.5" fill="currentColor" fillOpacity=".5" />
      {modelo === 'arco' && <path d="M27 24V14a7 7 0 0 1 14 0v10" fill="currentColor" fillOpacity=".35" />}
      {modelo === 'cartao' && <><circle cx="40" cy="16" r="10" fill="currentColor" fillOpacity=".2" /><rect x="27" y="5" width="13" height="14" rx="2" transform="rotate(-6 33 12)" fill="currentColor" fillOpacity=".45" /></>}
      {modelo === 'dupla' && <><rect x="25" y="5" width="9" height="14" rx="2" transform="rotate(-5 29 12)" fill="currentColor" fillOpacity=".45" /><rect x="36" y="5" width="9" height="14" rx="2" transform="rotate(5 40 12)" fill="currentColor" fillOpacity=".45" /></>}
    </svg>
  );
}

// Lista das peças com foto, com busca, para escolher a foto do banner.
function EscolherPeca({ arquivo, foto, escolhida, escolher, fechar }: { arquivo: ArquivoCatalogo; foto: (codigo: string) => string | null; escolhida?: string; escolher: (codigo: string) => void; fechar: () => void }) {
  const [busca, setBusca] = useState('');
  const pecas = useMemo(() => arquivo.categorias.flatMap((c) => c.produtos.filter((p) => p.codigo && foto(p.codigo)).map((p) => ({ codigo: p.codigo, nome: p.nome, categoria: c.nome }))), [arquivo, foto]);
  const termo = normalizar(busca);
  const visiveis = termo ? pecas.filter((p) => normalizar(`${p.codigo} ${p.nome} ${p.categoria}`).includes(termo)) : pecas;
  return (
    <div className="mt-3 rounded-xl bg-superficie-2/60 p-3 ring-1 ring-linha">
      <div className="flex items-center gap-2">
        <span className="relative min-w-0 flex-1">
          <MagnifyingGlass size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-suave" />
          <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar peça" aria-label="Buscar peça" className={`${campo(undefined)} pl-10 font-normal`} />
        </span>
        <button type="button" onClick={fechar} aria-label="Fechar" className="grid size-11 shrink-0 place-items-center rounded-full"><X size={18} /></button>
      </div>
      <ul className="mt-3 grid max-h-[340px] grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4">
        {visiveis.map((p) => (
          <li key={`${p.categoria}-${p.codigo}`}>
            <button type="button" onClick={() => escolher(p.codigo)} className={`block w-full overflow-hidden rounded-lg bg-superficie text-left ring-1 ${escolhida === p.codigo ? 'ring-2 ring-acento-escuro' : 'ring-linha'}`}>
              <img src={foto(p.codigo)!} alt="" loading="lazy" className="aspect-square w-full object-cover" />
              <span className="block truncate px-1.5 py-1 text-[12px] font-medium">{p.nome}</span>
            </button>
          </li>
        ))}
      </ul>
      {visiveis.length === 0 && <p className="mt-3 text-center text-[14px] text-suave">Nenhuma peça com foto encontrada.</p>}
    </div>
  );
}

// Barra fixa embaixo: Salvar e, quando há alteração, Descartar (opção A de 30/11/2026), que volta
// tudo ao último salvo na hora, sem perguntar e sem mexer no site.
export function BarraSalvar({ erros, conflito, recarregar, ocupado, alterado, salvar, descartar }: { erros: string[]; conflito: boolean; recarregar: () => void; ocupado: boolean; alterado: boolean; salvar: () => void; descartar: () => void }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-linha bg-fundo px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 md:px-0">
      <div className="mx-auto max-w-5xl md:px-6">
        {erros.length > 0 && (
          <div role="alert" className="mb-2 text-[14px] font-medium leading-snug text-red-700">
            {erros.map((e) => <p key={e}>{e}</p>)}
            {conflito && <button type="button" onClick={recarregar} className="mt-1 min-h-11 font-semibold underline">Recarregar</button>}
          </div>
        )}
        <BotoesSalvar ocupado={ocupado} alterado={alterado} salvar={salvar} descartar={descartar} />
      </div>
    </div>
  );
}


// Bolinhas de cor: as da marca e as já usadas em outros banners (coresSugeridas).
function CoresRapidas({ arquivo, atual, escolher }: { arquivo: ArquivoCatalogo; atual: string; escolher: (cor: string) => void }) {
  const { marca, usadas } = useMemo(() => coresSugeridas(arquivo), [arquivo]);
  const bolinha = (cor: string, nome: string, rotulo?: string) => (
    <button key={cor} type="button" onClick={() => escolher(cor)} aria-label={`Usar ${nome} (${cor.toUpperCase()})`} title={cor.toUpperCase()}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full pr-2 text-[14px] font-medium ${rotulo ? 'pl-1' : 'px-1'}`}>
      <span className={`size-8 rounded-full ring-1 ring-black/15 ${atual.toLowerCase() === cor ? 'outline-2 outline-offset-2 outline-acento-escuro' : ''}`} style={{ background: cor }} />
      {rotulo}
    </button>
  );
  return (
    <div className="mt-3 space-y-1.5 text-[13px] text-suave">
      <div className="flex flex-wrap items-center gap-x-2">
        <span className="w-[92px] shrink-0">Da sua marca:</span>
        {marca.map((c) => bolinha(c.cor, `a cor ${c.nome.toLowerCase()}`, c.nome))}
      </div>
      {usadas.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-1">
          <span className="w-[92px] shrink-0">Já usadas:</span>
          {usadas.map((cor) => bolinha(cor, 'esta cor'))}
        </div>
      )}
    </div>
  );
}
