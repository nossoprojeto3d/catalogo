import { ArrowDown, ArrowLeft, ArrowUp, Check, Copy, Desktop, DeviceMobile, ImageSquare, Plus, Trash } from '@phosphor-icons/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Botao } from '../components/Botoes';
import { ArteBanner } from '../components/ArteBanner';
import { normalizar, type ArquivoCatalogo } from '../lib/catalogo';
import { CORES_DE_FUNDO, destinoDisponivel, ehCategoriaDeBrindes, nomeDoDestino, novoId, type Banner, type FormaBanner } from '../lib/loja';
import { CAMPO, ROTULO } from './Acesso';
import { bannerVazio, errosDoBanner, IDENTIDADES, promptDoBanner, type ErrosDoBanner } from './banners';
import { Aviso, Bloco, campo, Interruptor, type FotoNova } from './Ficha';
import { carregarImagem, prepararFoto } from './foto';
import { ErroPainel } from './github';

// Banner do início em escala, do jeito que aparece no celular (375 px) ou no computador (1240 px).
function Previa({ banner, urlImagem, posicao, largura, altura }: { banner: Banner; urlImagem: string | null; posicao?: { x: number; y: number }; largura: number; altura: number }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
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
          <ArteBanner banner={banner} urlImagem={urlImagem} posicao={posicao} link={false} />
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
  const noAr = banners.filter((b) => b.ativo && b.imagem && destinoDisponivel(b.destino, arquivo.categorias)).length;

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
                  <span className="relative block h-[70px] w-[113px] shrink-0 overflow-hidden rounded-xl md:h-[86px] md:w-[139px]">
                    <span className="@container absolute left-0 top-0 block w-[375px] origin-top-left scale-[0.3] md:scale-[0.37]">
                      <ArteBanner banner={b} urlImagem={b.imagem ? urlImagem(b.imagem) : null} link={false} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{b.titulo || 'Sem título'}</span>
                    <span className="mt-0.5 block truncate text-[13px] text-suave">Leva para {nomeDoDestino(b.destino) || '...'}</span>
                    <span className="mt-1.5 flex flex-wrap gap-1">
                      {b.ativo ? <Etiqueta tom="noAr">No ar</Etiqueta> : <Etiqueta tom="pausado">Pausado</Etiqueta>}
                      {b.ativo && semPecas && <Etiqueta tom="alerta">Categoria vazia</Etiqueta>}
                      {!b.imagem && <Etiqueta tom="alerta">Sem imagem</Etiqueta>}
                    </span>
                  </span>
                </button>
                <span className="flex shrink-0 flex-col">
                  <button type="button" onClick={() => trocar(b.id, -1)} disabled={movendo || i === 0} aria-label={`Subir ${b.titulo}`} className="grid size-11 place-items-center rounded-full disabled:opacity-25"><ArrowUp size={18} /></button>
                  <button type="button" onClick={() => trocar(b.id, 1)} disabled={movendo || i === banners.length - 1} aria-label={`Descer ${b.titulo}`} className="grid size-11 place-items-center rounded-full disabled:opacity-25"><ArrowDown size={18} /></button>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}

export type PedidoBanner = { original: Banner | null; banner: Banner; arte?: string };

type PropsFicha = {
  inicial: Banner | null;
  arquivo: ArquivoCatalogo;
  fotos: Map<string, string>;
  urlImagem: (caminho: string) => string | null;
  salvar: (pedido: PedidoBanner) => Promise<void>;
  apagar: (original: Banner) => Promise<void>;
  voltar: () => void;
  recarregar: () => void;
  avisarAlterado: (alterado: boolean) => void;
};

const FORMAS: { valor: FormaBanner; nome: string }[] = [
  { valor: 'arco', nome: 'Arco' },
  { valor: 'cartao', nome: 'Cartão' },
  { valor: 'inteira', nome: 'Inteira' },
];

export function FichaBanner({ inicial, arquivo, fotos, urlImagem, salvar, apagar, voltar, recarregar, avisarAlterado }: PropsFicha) {
  const [b, setB] = useState<Banner>(() => inicial ?? bannerVazio(novoId('banner')));
  const [arte, setArte] = useState<FotoNova | null>(null);
  const [tela, setTela] = useState<'celular' | 'computador'>('celular');
  const [erros, setErros] = useState<string[]>([]);
  const [conflito, setConflito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [promptManual, setPromptManual] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const urlAberta = useRef<string | null>(null);
  useEffect(() => () => { if (urlAberta.current) URL.revokeObjectURL(urlAberta.current); }, []);

  const mudar = <K extends keyof Banner>(chave: K, valor: Banner[K]) => setB((atual) => ({ ...atual, [chave]: valor }));
  const limpo = (x: Banner): Banner => ({ ...x, titulo: x.titulo.trim(), texto: x.texto.trim(), botao: x.botao.trim(), tema: x.tema?.trim() ?? '', identidade: x.identidade?.trim() ?? '' });
  const alterado = !!arte || JSON.stringify(limpo(b)) !== JSON.stringify(inicial ? limpo(inicial) : limpo(bannerVazio(b.id)));
  useEffect(() => avisarAlterado(alterado), [alterado, avisarAlterado]);

  const ec: ErrosDoBanner = tentou ? errosDoBanner(b, !!arte || !!b.imagem) : {};
  const urlAtual = arte ? arte.url : b.imagem ? urlImagem(b.imagem) : null;
  const prompt = promptDoBanner({ tema: b.tema ?? '', identidade: b.identidade ?? '', fundo: b.fundo, forma: b.forma, titulo: b.titulo });

  // Destinos: todas as peças, brindes e cada categoria (vazia avisa que o banner não aparece).
  const destinos = useMemo(() => [
    { valor: '#produtos', nome: nomeDoDestino('#produtos') },
    { valor: '#brindes', nome: nomeDoDestino('#brindes') },
    ...arquivo.categorias.filter((c) => !ehCategoriaDeBrindes(c.nome)).map((c) => ({ valor: `#categoria/${encodeURIComponent(c.nome)}`, nome: c.produtos.length ? c.nome : `${c.nome} (vazia)` })),
  ], [arquivo]);

  const pecasComFoto = useMemo(() => arquivo.categorias.flatMap((c) => c.produtos)
    .map((p) => ({ nome: p.nome, codigo: p.codigo, arquivo: fotos.get(normalizar(p.codigo)) }))
    .filter((p): p is { nome: string; codigo: string; arquivo: string } => !!p.arquivo)
    .sort((x, y) => x.codigo.localeCompare(y.codigo)), [arquivo, fotos]);
  // A arte enviada antes continua disponível na lista, para voltar a ela.
  const arteEnviada = inicial?.imagem && !inicial.imagem.startsWith('imagens/') ? inicial.imagem : '';

  const escolherArte = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivoImagem = e.target.files?.[0];
    e.target.value = '';
    if (!arquivoImagem) return;
    const url = URL.createObjectURL(arquivoImagem);
    try {
      const img = await carregarImagem(url);
      if (urlAberta.current) URL.revokeObjectURL(urlAberta.current);
      urlAberta.current = url;
      setArte({ url, img, x: 50, y: 50 });
    } catch (falha) {
      URL.revokeObjectURL(url);
      setErros([(falha as Error).message]);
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
    const problemas = errosDoBanner(b, !!arte || !!b.imagem);
    const alvo = problemas.titulo ? 'banner-titulo' : problemas.botao ? 'banner-botao' : problemas.destino ? 'banner-destino' : problemas.imagem ? 'banner-imagem' : null;
    if (alvo) {
      const el = document.getElementById(alvo);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    setOcupado(true);
    try {
      const base64 = arte ? await prepararFoto(arte.img, arte.x, arte.y) : undefined;
      await salvar({ original: inicial, banner: limpo(b), arte: base64 });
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

  const sobraLados = !!arte && arte.img.naturalWidth / arte.img.naturalHeight > 4 / 3 + 0.01;
  const sobraAltura = !!arte && arte.img.naturalWidth / arte.img.naturalHeight < 4 / 3 - 0.01;
  const botaoContorno = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-superficie px-4 text-[15px] font-semibold ring-1 ring-texto/20';
  const segmento = (ativo: boolean) => `inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold ${ativo ? 'bg-texto text-fundo' : 'text-texto'}`;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-2 md:px-6">
      <button type="button" onClick={voltar} className="-ml-2 inline-flex h-11 items-center gap-1.5 rounded-full pl-2 pr-4 text-[16px] font-medium">
        <ArrowLeft size={22} /> Voltar
      </button>
      <h1 className="titulo mt-1 text-[26px] md:text-[30px]">{inicial ? inicial.titulo || 'Banner' : 'Novo banner'}</h1>

      <div className="mt-4 grid gap-3 md:grid-cols-2 md:items-start md:gap-4">
        <div className="min-w-0 space-y-3 md:sticky md:top-3 md:space-y-4">
          <Bloco titulo="Como aparece no site">
            <div className="mb-3 flex rounded-full bg-superficie-2 p-1" role="group" aria-label="Tamanho da prévia">
              <button type="button" aria-pressed={tela === 'celular'} onClick={() => setTela('celular')} className={segmento(tela === 'celular')}><DeviceMobile size={18} /> Celular</button>
              <button type="button" aria-pressed={tela === 'computador'} onClick={() => setTela('computador')} className={segmento(tela === 'computador')}><Desktop size={18} /> Computador</button>
            </div>
            {tela === 'celular'
              ? <Previa banner={b} urlImagem={urlAtual} posicao={arte ?? undefined} largura={375} altura={232} />
              : <Previa banner={b} urlImagem={urlAtual} posicao={arte ?? undefined} largura={1240} altura={420} />}
            {tela === 'celular' && b.texto && <p className="mt-1.5 text-[13px] text-suave">A frase de apoio aparece só no computador.</p>}
          </Bloco>

          <Bloco titulo="Imagem">
            <label className={ROTULO}>Tema
              <input className={`${CAMPO} mt-1.5 font-normal`} value={b.tema ?? ''} onChange={(e) => mudar('tema', e.target.value)} placeholder="Ex.: Dia das Mães, presentes delicados" />
            </label>
            <label className={`${ROTULO} mt-4`}>Identidade visual
              <textarea className={`${CAMPO} mt-1.5 h-20 py-3 font-normal`} value={b.identidade ?? ''} onChange={(e) => mudar('identidade', e.target.value)} placeholder="Estilo, clima, cores de apoio" />
            </label>
            <ul className="sem-barra -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
              {IDENTIDADES.map((ident) => {
                const ativo = b.identidade === ident;
                return (
                  <li key={ident} className="shrink-0">
                    <button type="button" aria-pressed={ativo} onClick={() => mudar('identidade', ativo ? '' : ident)} className={`inline-flex min-h-11 items-center gap-1 rounded-full px-3.5 text-[14px] font-medium ring-1 ${ativo ? 'bg-acento text-sobre-acento ring-acento-forte' : 'bg-superficie ring-linha'}`}>
                      {ativo && <Check size={14} weight="bold" />} {ident.split(',')[0]}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={copiarPrompt} className={botaoContorno}><Copy size={20} /> Copiar prompt</button>
              <label id="banner-imagem" tabIndex={-1} className={`${botaoContorno} cursor-pointer ${ec.imagem ? 'ring-2 ring-red-600' : ''}`}>
                <ImageSquare size={20} /> {urlAtual ? 'Trocar imagem' : 'Enviar imagem'}
                <input type="file" accept="image/*" className="sr-only" onChange={escolherArte} />
              </label>
            </div>
            <Aviso texto={ec.imagem} />
            {promptManual && (
              <label className={`${ROTULO} mt-3`}>Copie o texto abaixo
                <textarea readOnly value={prompt} onFocus={(e) => e.currentTarget.select()} className={`${CAMPO} mt-1.5 h-40 py-3 text-[14px] font-normal`} />
              </label>
            )}
            {arte && (sobraLados || sobraAltura) && (
              <label className={`${ROTULO} mt-3`}>Ajustar o corte
                <input type="range" min={0} max={100} value={sobraLados ? arte.x : arte.y} onChange={(e) => setArte({ ...arte, ...(sobraLados ? { x: Number(e.target.value) } : { y: Number(e.target.value) }) })} className="mt-2 h-8 w-full accent-[#4a6400]" />
              </label>
            )}
            {!arte && pecasComFoto.length > 0 && (
              <label className={`${ROTULO} mt-4`}>Ou use a foto de uma peça
                <select className={`${CAMPO} mt-1.5 font-normal`} value={b.imagem} onChange={(e) => mudar('imagem', e.target.value)}>
                  <option value={arteEnviada}>{arteEnviada ? 'Arte enviada' : 'Nenhuma'}</option>
                  {pecasComFoto.map((p) => <option key={p.codigo} value={`imagens/${p.arquivo}`}>{p.codigo} · {p.nome}</option>)}
                </select>
              </label>
            )}
          </Bloco>
        </div>

        <div className="min-w-0 space-y-3 md:space-y-4">
          <Bloco titulo="Texto">
            <div className="space-y-4">
              <div>
                <label className={ROTULO}>Título
                  <input id="banner-titulo" className={`${campo(ec.titulo)} mt-1.5 font-normal`} value={b.titulo} onChange={(e) => mudar('titulo', e.target.value)} maxLength={60} aria-invalid={!!ec.titulo} />
                </label>
                <Aviso texto={ec.titulo} />
              </div>
              <label className={ROTULO}>Frase de apoio
                <input className={`${CAMPO} mt-1.5 font-normal`} value={b.texto} onChange={(e) => mudar('texto', e.target.value)} placeholder="Opcional, só no computador" />
              </label>
              <div>
                <label className={ROTULO}>Botão
                  <input id="banner-botao" className={`${campo(ec.botao)} mt-1.5 font-normal`} value={b.botao} onChange={(e) => mudar('botao', e.target.value)} maxLength={40} aria-invalid={!!ec.botao} />
                </label>
                <Aviso texto={ec.botao} />
              </div>
              <div>
                <label className={ROTULO}>Leva para
                  <select id="banner-destino" className={`${campo(ec.destino)} mt-1.5 font-normal`} value={b.destino} onChange={(e) => mudar('destino', e.target.value)} aria-invalid={!!ec.destino}>
                    <option value="" disabled hidden>Escolha onde o banner leva</option>
                    {destinos.map((d) => <option key={d.valor} value={d.valor}>{d.nome}</option>)}
                  </select>
                </label>
                <Aviso texto={ec.destino} />
                {b.destino && !destinoDisponivel(b.destino, arquivo.categorias) && <p className="mt-1.5 text-[13px] text-suave">Sem peças lá agora: o banner fica escondido até a categoria ter peças.</p>}
              </div>
            </div>
          </Bloco>

          <Bloco titulo="Cor de fundo">
            <ul className="flex flex-wrap gap-2">
              {CORES_DE_FUNDO.map((c) => (
                <li key={c.cor}>
                  <button type="button" onClick={() => mudar('fundo', c.cor)} aria-pressed={b.fundo === c.cor} aria-label={c.nome} title={c.nome} className={`grid size-11 place-items-center rounded-full ring-1 ring-texto/20 ${b.fundo === c.cor ? 'outline-2 outline-offset-2 outline-texto' : ''}`} style={{ background: c.cor }} />
                </li>
              ))}
              <li>
                <label className="relative grid size-11 cursor-pointer place-items-center overflow-hidden rounded-full text-[12px] font-semibold ring-1 ring-texto/20" style={{ background: 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }} title="Outra cor">
                  <span className="sr-only">Outra cor</span>
                  <input type="color" value={b.fundo} onChange={(e) => mudar('fundo', e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
                </label>
              </li>
            </ul>
            <p className="mt-2 text-[13px] text-suave">O texto e o botão mudam de cor sozinhos para ficar legíveis.</p>
          </Bloco>

          <Bloco titulo="Formato da imagem">
            <div className="flex rounded-full bg-superficie-2 p-1" role="group" aria-label="Formato da imagem">
              {FORMAS.map((f) => <button key={f.valor} type="button" aria-pressed={b.forma === f.valor} onClick={() => mudar('forma', f.valor)} className={segmento(b.forma === f.valor)}>{f.nome}</button>)}
            </div>
          </Bloco>

          <Bloco titulo="Opções">
            <Interruptor rotulo="No ar" ajuda="Desligado, o banner sai do site e fica guardado aqui." ligado={b.ativo} mudar={(v) => mudar('ativo', v)} />
          </Bloco>

          {inicial && (
            <button type="button" onClick={tocarApagar} disabled={ocupado} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full text-[15px] font-medium text-red-700 disabled:opacity-50">
              <Trash size={18} /> {confirmarApagar ? 'Toque de novo para apagar de vez' : 'Apagar este banner'}
            </button>
          )}
        </div>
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
