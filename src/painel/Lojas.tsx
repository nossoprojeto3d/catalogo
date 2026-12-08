import { ArrowLeft, ArrowSquareOut, ArrowsClockwise, Buildings, CaretRight, Check, CheckCircle, ClockCountdown, Copy, Lock, LockOpen, PencilSimple, Plus, Trash, XCircle } from '@phosphor-icons/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Botao, BotaoLink, IconeWhats } from '../components/Botoes';
import { CAMPO, ROTULO } from './estilos';
import { avisosDaCobranca, cobrancaVazia, dataCurta, hojeLocal, lerValor, mesSeguinte, valorEmReais, type Aviso, type Cobranca } from './cobranca';
import { conferirDominio, consultarDns, IPS_DO_GITHUB, ALVO_DO_WWW, siteResponde, type Item, type Resumo } from './dominio';
import { apagarLoja, bloquearLoja, conferirDominioNoGithub, criarLoja, enderecoDoNome, listarCobrancas, listarLojas, mudarDominio, salvarCobranca, siteDaLoja, type Loja, type LojaCriada, type LojaNova } from './nuvem';

// Tela Lojas do administrador (opção A de 29/11/2026): lista das lojas e botão que abre a ficha de loja nova.
// Tocar numa loja abre a ficha dela (opção B de 29/11/2026): links, domínio, bloqueio e, separado, apagar.
// No computador (opção B de 29/11/2026): lista à esquerda e ficha (ou Nova loja) à direita, na mesma tela.
// No celular, uma coisa por vez: lista, e a ficha por cima com "← Lojas".
type Modo = { tipo: 'lista' } | { tipo: 'nova' } | { tipo: 'criada'; loja: LojaCriada & LojaNova } | { tipo: 'loja'; slug: string };

export function BotaoLojas({ abrir }: { abrir: () => void }) {
  return (
    <button type="button" onClick={abrir} className="grid size-11 place-items-center rounded-full" aria-label="Lojas">
      <Buildings size={22} />
    </button>
  );
}

export function TelaLojas({ voltar }: { voltar: () => void }) {
  const [lojas, setLojas] = useState<Loja[]>([]);
  // Lembretes de cobrança por loja (cartão Cobrança da ficha e selo da lista, opção A de 29/11/2026).
  const [cobrancas, setCobrancas] = useState<Map<string, Cobranca>>(new Map());
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [modo, setModo] = useState<Modo>({ tipo: 'lista' });

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [lista, contas] = await Promise.all([listarLojas(), listarCobrancas().catch(() => [] as Cobranca[])]);
      setLojas(lista);
      setCobrancas(new Map(contas.map((c) => [c.slug, c])));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as lojas.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const irPara = (novo: Modo) => { setModo(novo); scrollTo(0, 0); };

  // No computador, abre já com a primeira loja na direita (e de novo depois de apagar uma).
  useEffect(() => {
    if (modo.tipo === 'lista' && lojas.length && matchMedia('(min-width: 768px)').matches) setModo({ tipo: 'loja', slug: lojas[0].slug });
  }, [lojas, modo.tipo]);

  const aberta = modo.tipo === 'loja' ? lojas.find((l) => l.slug === modo.slug) : undefined;
  const direita =
    modo.tipo === 'nova' ? (
      <FichaLoja voltar={() => irPara({ tipo: 'lista' })} criada={(loja) => { irPara({ tipo: 'criada', loja }); void recarregar(); }} />
    ) : modo.tipo === 'criada' ? (
      <LojaPronta loja={modo.loja} voltar={() => irPara({ tipo: 'lista' })} />
    ) : aberta ? (
      <FichaDaLoja
        key={aberta.slug}
        loja={aberta}
        cobranca={cobrancas.get(aberta.slug)}
        salvouCobranca={(c) => setCobrancas((m) => new Map(m).set(c.slug, c))}
        voltar={() => irPara({ tipo: 'lista' })}
        mudou={(nova) => setLojas((todas) => todas.map((l) => (l.slug === nova.slug ? nova : l)))}
        apagada={() => { setLojas((todas) => todas.filter((l) => l.slug !== aberta.slug)); irPara({ tipo: 'lista' }); }}
      />
    ) : null;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-3 md:grid md:grid-cols-[300px_minmax(0,1fr)] md:items-start md:gap-8 md:px-6">
      <div className={`md:sticky md:top-3 ${direita ? 'max-md:hidden' : ''}`}>
        <div className="flex items-center justify-between">
          <button type="button" onClick={voltar} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold">
            <ArrowLeft size={20} /> Voltar
          </button>
          <button type="button" onClick={() => void recarregar()} disabled={carregando} className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-medium text-suave disabled:opacity-50">
            <ArrowsClockwise size={18} className={carregando ? 'animate-spin motion-reduce:animate-none' : ''} /> Atualizar
          </button>
        </div>
        <h1 className="titulo mt-2 text-[28px]">Lojas{lojas.length ? <span className="tabular-nums text-suave"> ({lojas.length})</span> : null}</h1>
        <p className="mt-1 text-[15px] leading-relaxed text-suave">Cada loja tem um só dono, que entra com o Gmail dele.</p>
        <Botao className="mt-4 w-full" icone={<Plus size={20} weight="bold" />} onClick={() => irPara({ tipo: 'nova' })} aria-pressed={modo.tipo === 'nova'}>Nova loja</Botao>

        {erro ? (
          <p role="alert" className="mt-8 text-center text-[15px] text-suave">{erro}</p>
        ) : carregando && !lojas.length ? (
          <p role="status" className="mt-8 text-center text-[15px] text-suave">Carregando...</p>
        ) : (
          <ul className="mt-4 divide-y divide-linha md:space-y-1 md:divide-y-0">
            {lojas.map((l) => <LinhaLoja key={l.slug} loja={l} cobranca={cobrancas.get(l.slug)} ativa={aberta?.slug === l.slug} abrir={() => irPara({ tipo: 'loja', slug: l.slug })} />)}
          </ul>
        )}
      </div>

      <div className={direita ? '' : 'max-md:hidden'}>
        {direita ?? <p className="mt-16 text-center text-[15px] text-suave">Escolha uma loja na lista ou crie uma nova.</p>}
      </div>
    </main>
  );
}

const LINK = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold ring-1 ring-texto/20 hover:ring-texto/50';
const LOJA_DA_CASA = 'catalogo';
const endereco = (l: Loja) => siteDaLoja(l).replace(/^https:\/\//, '').replace(/\/$/, '');

const SELO = 'shrink-0 rounded-full px-2.5 py-0.5 text-[13px] font-semibold';
const COR_DO_AVISO: Record<Aviso['tom'], string> = {
  atrasada: 'bg-red-100 text-red-800',
  perto: 'bg-amber-100 text-amber-900',
  cortesia: 'bg-emerald-100 text-emerald-900',
};

function SeloAviso({ aviso }: { aviso: Aviso }) {
  return <span className={`${SELO} ${COR_DO_AVISO[aviso.tom]}`}>{aviso.texto}</span>;
}

// Um selo só, o mais importante: bloqueada, depois a cobrança mais urgente, depois "dono não entrou".
// Na ficha, a cobrança já tem o cartão dela: o título mostra só bloqueada ou "dono não entrou".
function Selo({ loja, cobranca, semCobranca = false }: { loja: Loja; cobranca?: Cobranca; semCobranca?: boolean }) {
  if (loja.bloqueada) return <span className={`${SELO} bg-red-100 text-red-800`}>Bloqueada</span>;
  const aviso = semCobranca ? undefined : avisosDaCobranca(cobranca, hojeLocal(), !!loja.dominio)[0];
  if (aviso) return <SeloAviso aviso={aviso} />;
  if (!loja.dono_id) return <span className={`${SELO} bg-superficie-2 font-medium text-suave`}>Dono não entrou</span>;
  return null;
}

function LinhaLoja({ loja, cobranca, ativa, abrir }: { loja: Loja; cobranca?: Cobranca; ativa: boolean; abrir: () => void }) {
  return (
    <li>
      <button type="button" onClick={abrir} aria-current={ativa ? 'true' : undefined} className={`flex w-full items-center gap-3 py-4 text-left md:rounded-xl md:px-3 md:py-3 ${ativa ? 'md:bg-superficie md:ring-1 md:ring-linha' : 'md:hover:bg-superficie/60'}`}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px] font-semibold">{loja.nome}</span>
          <span className="block truncate text-[14px] text-suave">{endereco(loja)} · {loja.dono_email}</span>
          <span className="mt-1.5 flex empty:hidden"><Selo loja={loja} cobranca={cobranca} /></span>
        </span>
        <CaretRight size={18} className="shrink-0 text-suave md:hidden" aria-hidden />
      </button>
    </li>
  );
}

/* ---------- ficha de uma loja que já existe ---------- */

const BLOCO_SOLTO = 'rounded-2xl bg-superficie p-4 ring-1 ring-linha md:p-5';
const BLOCO = `mt-4 ${BLOCO_SOLTO}`;
// Endereços do GitHub Pages para o DNS do domínio próprio.

type PropsFicha = { loja: Loja; cobranca?: Cobranca; salvouCobranca: (c: Cobranca) => void; voltar: () => void; mudou: (l: Loja) => void; apagada: () => void };

function FichaDaLoja({ loja, cobranca, salvouCobranca, voltar, mudou, apagada }: PropsFicha) {
  const site = siteDaLoja(loja);
  const daCasa = loja.slug === LOJA_DA_CASA;
  const [ocupado, setOcupado] = useState<'' | 'bloqueio' | 'dominio' | 'apagar'>('');
  const [dominio, setDominio] = useState(loja.dominio ?? '');
  const [erroDominio, setErroDominio] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erroApagar, setErroApagar] = useState('');

  const trocarBloqueio = async () => {
    const bloquear = !loja.bloqueada;
    if (bloquear && !confirm(`Bloquear ${loja.nome}? O catálogo sai do ar para os clientes e o dono perde o painel até você desbloquear.`)) return;
    setOcupado('bloqueio');
    try {
      await bloquearLoja(loja.slug, bloquear);
      mudou({ ...loja, bloqueada: bloquear, bloqueada_em: bloquear ? new Date().toISOString() : null });
      toast.success(bloquear ? `${loja.nome} bloqueada. O site muda em 1 a 2 minutos.` : `${loja.nome} desbloqueada. O catálogo volta em 1 a 2 minutos.`);
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : 'Não foi possível mudar o bloqueio.');
    } finally {
      setOcupado('');
    }
  };

  const salvarDominio = async (novo: string) => {
    setErroDominio('');
    setOcupado('dominio');
    try {
      const r = await mudarDominio(loja.slug, novo);
      mudou({ ...loja, dominio: r.dominio });
      setDominio(r.dominio ?? '');
      toast.success(r.dominio ? `Domínio salvo. Acompanhe a situação logo abaixo.` : 'Domínio tirado. A loja volta para o endereço da Nosso Projeto em 1 a 2 minutos.');
    } catch (falha) {
      setErroDominio(falha instanceof Error ? falha.message : 'Não foi possível mudar o domínio.');
    } finally {
      setOcupado('');
    }
  };

  const apagar = async () => {
    setErroApagar('');
    if (confirmacao.trim().toLowerCase() !== loja.slug) return setErroApagar(`Escreva ${loja.slug} para confirmar.`);
    setOcupado('apagar');
    try {
      await apagarLoja(loja.slug, confirmacao);
      toast.success(`${loja.nome} apagada.`);
      apagada();
    } catch (falha) {
      setErroApagar(falha instanceof Error ? falha.message : 'Não foi possível apagar a loja.');
      setOcupado('');
    }
  };

  return (
    <div>
      <button type="button" onClick={voltar} disabled={!!ocupado} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold disabled:opacity-50 md:hidden">
        <ArrowLeft size={20} /> Lojas
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-2 md:mt-[52px]">
        <h1 className="titulo text-[28px]">{loja.nome}</h1>
        <Selo loja={loja} cobranca={cobranca} semCobranca={!daCasa} />
      </div>

      <section className={`${BLOCO} lg:flex lg:items-end lg:justify-between lg:gap-6`}>
        <dl className="flex min-w-0 flex-wrap gap-x-8 gap-y-3 text-[15px] lg:flex-1">
          <div className="min-w-0"><dt className="text-[13px] text-suave">Site</dt><dd className="font-medium [overflow-wrap:anywhere]">{endereco(loja)}</dd></div>
          <div className="min-w-0"><dt className="text-[13px] text-suave">Gmail do dono</dt><dd className="font-medium [overflow-wrap:anywhere]">{loja.dono_email}{!loja.dono_id && <span className="font-normal text-suave"> (ainda não entrou)</span>}</dd></div>
        </dl>
        <p className="mt-4 flex shrink-0 flex-wrap gap-2 lg:mt-0">
          <a href={site} target="_blank" rel="noreferrer" className={LINK}><ArrowSquareOut size={18} /> Ver site</a>
          <a href={`${site}painel/`} target="_blank" rel="noreferrer" className={LINK}><ArrowSquareOut size={18} /> Painel</a>
        </p>
      </section>

      {!daCasa && (
        <>
          <CartaoCobranca loja={loja} cobranca={cobranca ?? cobrancaVazia(loja.slug)} salvou={salvouCobranca} />

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <section className={BLOCO_SOLTO}>
            <h2 className="text-[17px] font-semibold">Domínio próprio</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-suave">Opcional, pago pelo dono. Sem domínio, a loja fica em nossoprojeto3d.com.br/{loja.slug}.</p>
            <label className={`${ROTULO} mt-3`}>Domínio
              <input className={`${CAMPO} mt-1.5 font-normal`} placeholder="lojadolucca.com.br" value={dominio} onChange={(e) => { setDominio(e.target.value); setErroDominio(''); }} autoCapitalize="none" autoComplete="off" spellCheck={false} inputMode="url" disabled={!!ocupado} />
            </label>
            {erroDominio && <p role="alert" className="mt-2 text-[15px] font-medium text-red-700">{erroDominio}</p>}
            <div className="mt-3 flex gap-2">
              <Botao className="flex-1 px-3" disabled={!!ocupado || !dominio.trim() || dominio.trim() === loja.dominio} onClick={() => void salvarDominio(dominio)}>{ocupado === 'dominio' ? 'Salvando...' : loja.dominio ? 'Salvar' : 'Salvar domínio'}</Botao>
              {loja.dominio && <Botao tom="contorno" className="flex-1 px-3" disabled={!!ocupado} onClick={() => void salvarDominio('')}>Tirar</Botao>}
            </div>
            {loja.dominio && <SituacaoDoDominio key={loja.dominio} slug={loja.slug} dominio={loja.dominio} />}
            <GuiaDoDns dominio={loja.dominio ?? (dominio.trim() || 'dominiodaloja.com.br')} />
          </section>

          <section className={BLOCO_SOLTO}>
            <h2 className="text-[17px] font-semibold">Pagamento</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-suave">
              {loja.bloqueada
                ? 'A loja está bloqueada: o catálogo mostra "indisponível" e o dono não entra no painel. Nada foi apagado.'
                : 'Sem pagamento, bloqueie: o catálogo sai do ar para os clientes e o dono perde o painel. Nada é apagado e tudo volta ao desbloquear.'}
            </p>
            <Botao tom={loja.bloqueada ? 'acento' : 'contorno'} className="mt-3 w-full sm:w-auto" disabled={!!ocupado} icone={loja.bloqueada ? <LockOpen size={20} /> : <Lock size={20} />} onClick={() => void trocarBloqueio()}>
              {ocupado === 'bloqueio' ? 'Salvando...' : loja.bloqueada ? 'Desbloquear loja' : 'Bloquear loja'}
            </Botao>
          </section>
          </div>

          <section className="mt-8 rounded-2xl p-4 ring-2 ring-red-200 md:p-5">
            <h2 className="text-[17px] font-semibold text-red-800">Zona de perigo</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-suave">Apagar tira o site do ar e apaga produtos, fotos e o cadastro do dono. Não tem volta.</p>
            <div className="mt-3 md:flex md:items-end md:gap-3">
              <label className={`${ROTULO} md:flex-1`}>Para confirmar, escreva <span className="font-bold">{loja.slug}</span>
                <input className={`${CAMPO} mt-1.5 font-normal`} value={confirmacao} onChange={(e) => { setConfirmacao(e.target.value); setErroApagar(''); }} autoCapitalize="none" autoComplete="off" spellCheck={false} disabled={!!ocupado} />
              </label>
              <button type="button" disabled={!!ocupado || confirmacao.trim().toLowerCase() !== loja.slug} onClick={() => void apagar()} className="mt-3 inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-full bg-red-700 px-5 text-[16px] font-semibold text-white transition-[scale] active:scale-[0.98] disabled:opacity-40 md:mt-0 md:w-auto">
                <Trash size={20} /> {ocupado === 'apagar' ? 'Apagando...' : 'Apagar loja'}
              </button>
            </div>
            {erroApagar && <p role="alert" className="mt-2 text-[15px] font-medium text-red-700">{erroApagar}</p>}
          </section>
        </>
      )}
    </div>
  );
}

/* ---------- cobrança: lembretes de mensalidade e domínio ---------- */

function CartaoCobranca({ loja, cobranca, salvou }: { loja: Loja; cobranca: Cobranca; salvou: (c: Cobranca) => void }) {
  const [editando, setEditando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [rascunho, setRascunho] = useState({ valor: '', vence: '', cortesia: false, dominioVence: '', anotacao: '' });
  const [erro, setErro] = useState('');
  const avisos = avisosDaCobranca(cobranca, hojeLocal(), !!loja.dominio);
  const avisoMensalidade = avisos.find((a) => a.texto.startsWith('Mensalidade'));
  const avisoDominio = avisos.find((a) => a.texto.startsWith('Domínio'));
  const vazio = cobranca.valor === null && !cobranca.vence && !cobranca.cortesia && !cobranca.dominio_vence && !cobranca.anotacao;

  const gravar = async (nova: Cobranca, aviso: string) => {
    setSalvando(true);
    setErro('');
    try {
      await salvarCobranca(nova);
      salvou(nova);
      toast.success(aviso);
      return true;
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.');
      return false;
    } finally {
      setSalvando(false);
    }
  };

  const abrirEdicao = () => {
    setRascunho({
      valor: cobranca.valor === null ? '' : cobranca.valor.toFixed(2).replace('.', ','),
      vence: cobranca.vence ?? '',
      cortesia: cobranca.cortesia,
      dominioVence: cobranca.dominio_vence ?? '',
      anotacao: cobranca.anotacao ?? '',
    });
    setErro('');
    setEditando(true);
  };

  const salvarEdicao = async () => {
    const valor = lerValor(rascunho.valor);
    if (Number.isNaN(valor)) return setErro('Confira o valor, como 49,90.');
    const nova: Cobranca = { slug: loja.slug, valor, vence: rascunho.vence || null, cortesia: rascunho.cortesia, dominio_vence: rascunho.dominioVence || null, anotacao: rascunho.anotacao.trim() || null };
    if (await gravar(nova, 'Cobrança salva.')) setEditando(false);
  };

  const marcarPaga = () => {
    if (!cobranca.vence) return;
    const proximo = mesSeguinte(cobranca.vence);
    void gravar({ ...cobranca, vence: proximo }, `Paga. Próximo vencimento: ${dataCurta(proximo)}.`);
  };

  const linha = 'grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[140px_minmax(0,1fr)] sm:items-center sm:gap-4';

  return (
    <section className={BLOCO}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[17px] font-semibold">Cobrança</h2>
        {!editando && (
          <button type="button" onClick={abrirEdicao} className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold">
            <PencilSimple size={18} /> Editar
          </button>
        )}
      </div>

      {editando ? (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <label className={ROTULO}>Valor da mensalidade <span className="font-normal text-suave">(opcional)</span>
            <span className="relative mt-1.5 block">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-normal text-suave">R$</span>
              <input className={`${CAMPO} pl-11 font-normal`} inputMode="decimal" placeholder="49,90" value={rascunho.valor} onChange={(e) => setRascunho({ ...rascunho, valor: e.target.value })} disabled={salvando || rascunho.cortesia} />
            </span>
          </label>
          <label className={ROTULO}>Próximo vencimento <span className="font-normal text-suave">(opcional)</span>
            <input type="date" className={`${CAMPO} mt-1.5 font-normal`} value={rascunho.vence} onChange={(e) => setRascunho({ ...rascunho, vence: e.target.value })} disabled={salvando || rascunho.cortesia} />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] md:col-span-2">
            <input type="checkbox" className="size-5 accent-[var(--color-acento-escuro)]" checked={rascunho.cortesia} onChange={(e) => setRascunho({ ...rascunho, cortesia: e.target.checked })} disabled={salvando} />
            <span><b className="font-semibold">Cortesia</b> <span className="text-suave">(catálogo de presente, sem mensalidade)</span></span>
          </label>
          {loja.dominio && (
            <label className={ROTULO}>Domínio vence em <span className="font-normal text-suave">(opcional)</span>
              <input type="date" className={`${CAMPO} mt-1.5 font-normal`} value={rascunho.dominioVence} onChange={(e) => setRascunho({ ...rascunho, dominioVence: e.target.value })} disabled={salvando} />
            </label>
          )}
          <label className={`${ROTULO} md:col-span-2`}>Anotação <span className="font-normal text-suave">(opcional, só você vê)</span>
            <textarea className={`${CAMPO} mt-1.5 h-20 py-3 font-normal leading-relaxed`} maxLength={300} placeholder="Ex.: paga por Pix todo dia 5" value={rascunho.anotacao} onChange={(e) => setRascunho({ ...rascunho, anotacao: e.target.value })} disabled={salvando} />
          </label>
          {erro && <p role="alert" className="text-[15px] font-medium text-red-700 md:col-span-2">{erro}</p>}
          <div className="flex gap-2 md:col-span-2">
            <Botao className="flex-1 md:flex-none md:px-8" disabled={salvando} onClick={() => void salvarEdicao()}>{salvando ? 'Salvando...' : 'Salvar'}</Botao>
            <Botao tom="contorno" className="flex-1 md:flex-none md:px-8" disabled={salvando} onClick={() => setEditando(false)}>Cancelar</Botao>
          </div>
        </div>
      ) : vazio ? (
        <p className="mt-1 text-[14px] leading-relaxed text-suave">Sem lembretes. Toque em Editar para anotar o valor e o vencimento da mensalidade{loja.dominio ? ' e do domínio' : ''}.</p>
      ) : (
        <div className="mt-3 divide-y divide-linha text-[15px]">
          <div className={linha}>
            <span className="text-[13px] text-suave sm:text-[15px]">Mensalidade</span>
            {cobranca.cortesia ? (
              <span className="flex flex-wrap items-center gap-2"><SeloAviso aviso={{ tom: 'cortesia', texto: 'Cortesia', dias: 0 }} /> <span className="text-suave">sem mensalidade</span></span>
            ) : (
              <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="font-medium">
                  {cobranca.valor !== null ? valorEmReais(cobranca.valor) : 'Sem valor'}
                  {cobranca.vence ? ` · vence ${dataCurta(cobranca.vence)}` : ''}
                </span>
                {avisoMensalidade && <SeloAviso aviso={avisoMensalidade} />}
                {cobranca.vence && (
                  <button type="button" onClick={marcarPaga} disabled={salvando} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold ring-1 ring-texto/20 hover:ring-texto/50 disabled:opacity-50">
                    <Check size={18} weight="bold" /> Paga
                  </button>
                )}
              </span>
            )}
          </div>
          {loja.dominio && cobranca.dominio_vence && (
            <div className={linha}>
              <span className="text-[13px] text-suave sm:text-[15px]">Domínio</span>
              <span className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="font-medium">vence {dataCurta(cobranca.dominio_vence)}</span>{avisoDominio && <SeloAviso aviso={avisoDominio} />}</span>
            </div>
          )}
          {cobranca.anotacao && (
            <div className={linha}>
              <span className="text-[13px] text-suave sm:text-[15px]">Anotação</span>
              <span className="whitespace-pre-line">{cobranca.anotacao}</span>
            </div>
          )}
          {erro && <p role="alert" className="pt-3 text-[15px] font-medium text-red-700">{erro}</p>}
        </div>
      )}
    </section>
  );
}

/* ---------- ficha da loja nova ---------- */

// Aceita (62) 99999-8888 ou 5562999998888; devolve só os dígitos, com o 55 do Brasil.
export function zapCompleto(texto: string) {
  const d = texto.replace(/\D/g, '');
  return d.length === 10 || d.length === 11 ? `55${d}` : d;
}

export function conferirLoja(l: LojaNova): string | null {
  if (!l.nome.trim()) return 'Escreva o nome da loja.';
  if (!/^[a-z0-9][a-z0-9-]{1,29}$/.test(l.slug)) return 'O endereço usa só letras minúsculas, números e hífen (de 2 a 30).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(l.email.trim())) return 'Confira o Gmail do dono.';
  const zap = zapCompleto(l.whatsapp);
  if (zap.length < 12 || zap.length > 13) return 'Confira o WhatsApp: DDD e número, como (62) 99999-8888.';
  return null;
}

function FichaLoja({ voltar, criada }: { voltar: () => void; criada: (loja: LojaCriada & LojaNova) => void }) {
  const [loja, setLoja] = useState<LojaNova>({ nome: '', slug: '', email: '', whatsapp: '', instagram: '' });
  const [slugMexido, setSlugMexido] = useState(false);
  const [erro, setErro] = useState('');
  const [criando, setCriando] = useState(false);

  const mudar = (campo: keyof LojaNova, valor: string) => {
    setErro('');
    setLoja((l) => ({ ...l, [campo]: valor, ...(campo === 'nome' && !slugMexido ? { slug: enderecoDoNome(valor) } : {}) }));
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const problema = conferirLoja(loja);
    if (problema) return setErro(problema);
    const pedido = { ...loja, nome: loja.nome.trim(), email: loja.email.trim().toLowerCase(), whatsapp: zapCompleto(loja.whatsapp), instagram: loja.instagram.replace(/^@/, '').trim() };
    setCriando(true);
    try {
      criada({ ...pedido, ...(await criarLoja(pedido)) });
      toast.success(`Loja ${pedido.nome} criada.`);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível criar a loja.');
      setCriando(false);
    }
  };

  return (
    <div>
      <button type="button" onClick={voltar} disabled={criando} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold disabled:opacity-50 md:hidden">
        <ArrowLeft size={20} /> Lojas
      </button>
      <h1 className="titulo mt-2 text-[28px] md:mt-[52px]">Nova loja</h1>
      <p className="mt-1 text-[15px] leading-relaxed text-suave">Cria o site e o painel da loja. O dono entra com o Gmail abaixo e já cai no painel dele.</p>

      <form onSubmit={(e) => void enviar(e)} className="mt-5 grid gap-5 rounded-2xl md:grid-cols-2 md:gap-x-5 md:bg-superficie md:p-5 md:ring-1 md:ring-linha" noValidate>
        <label className="block">
          <span className={ROTULO}>Nome da loja</span>
          <input className={`${CAMPO} mt-1.5`} value={loja.nome} onChange={(e) => mudar('nome', e.target.value)} maxLength={40} autoComplete="off" disabled={criando} />
        </label>
        <label className="block">
          <span className={ROTULO}>Endereço</span>
          <span className={`${CAMPO} mt-1.5 flex items-center gap-0 focus-within:outline-2 focus-within:outline-acento-escuro`}>
            <span className="shrink-0 text-suave">nossoprojeto3d.com.br/</span>
            <input
              className="h-full min-w-0 flex-1 bg-transparent outline-none"
              value={loja.slug}
              onChange={(e) => { setSlugMexido(true); mudar('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')); }}
              maxLength={30}
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              disabled={criando}
            />
          </span>
          <span className="mt-1 block text-[14px] text-suave">Não dá para mudar depois.</span>
        </label>
        <label className="block">
          <span className={ROTULO}>Gmail do dono</span>
          <input className={`${CAMPO} mt-1.5`} type="email" inputMode="email" autoCapitalize="none" autoComplete="off" value={loja.email} onChange={(e) => mudar('email', e.target.value)} disabled={criando} />
          <span className="mt-1 block text-[14px] text-suave">Só essa conta vai abrir o painel desta loja.</span>
        </label>
        <label className="block">
          <span className={ROTULO}>WhatsApp da loja</span>
          <input className={`${CAMPO} mt-1.5`} type="tel" inputMode="tel" placeholder="(62) 99999-8888" value={loja.whatsapp} onChange={(e) => mudar('whatsapp', e.target.value)} disabled={criando} />
        </label>
        <label className="block">
          <span className={ROTULO}>Instagram <span className="font-normal text-suave">(opcional)</span></span>
          <input className={`${CAMPO} mt-1.5`} placeholder="@loja" autoCapitalize="none" autoComplete="off" value={loja.instagram} onChange={(e) => mudar('instagram', e.target.value)} disabled={criando} />
        </label>

        {erro && <p role="alert" className="text-[15px] font-medium text-red-700 md:col-span-2">{erro}</p>}
        <div className="md:col-span-2 md:flex md:items-center md:gap-4">
          <Botao type="submit" className="w-full md:w-auto md:px-8" disabled={criando}>{criando ? 'Criando a loja...' : 'Criar loja'}</Botao>
          {criando && <p role="status" className="mt-3 text-center text-[14px] text-suave md:mt-0 md:text-left">Pode levar até 1 minuto. Não feche esta tela.</p>}
        </div>
      </form>
    </div>
  );
}

/* ---------- loja criada: links para mandar ao cliente ---------- */

export const mensagemDaLoja = (l: LojaCriada & LojaNova) =>
  `Olá! O catálogo da ${l.nome} está pronto.\n\nSite: ${l.site}\nPainel: ${l.painel}\n\nPara editar, entre no painel com o Gmail ${l.email}.`;

function LojaPronta({ loja, voltar }: { loja: LojaCriada & LojaNova; voltar: () => void }) {
  const mensagem = mensagemDaLoja(loja);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(mensagem);
      toast.success('Mensagem copiada.');
    } catch {
      toast.error('Não foi possível copiar. Selecione o texto e copie.');
    }
  };
  return (
    <div className="max-w-xl">
      <button type="button" onClick={voltar} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold md:hidden">
        <ArrowLeft size={20} /> Lojas
      </button>
      <CheckCircle size={40} weight="fill" className="mt-3 text-acento-escuro md:mt-[52px]" aria-hidden />
      <h1 className="titulo mt-2 text-[28px]">{loja.nome} criada</h1>
      <p className="mt-1 text-[15px] leading-relaxed text-suave">O site fica pronto em 1 a 2 minutos. Mande os links para o dono:</p>
      <p className="mt-4 whitespace-pre-line rounded-2xl bg-superficie p-4 text-[15px] leading-relaxed ring-1 ring-linha">{mensagem}</p>
      <div className="mt-4 flex flex-col gap-3 md:flex-row">
        <BotaoLink href={`https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noreferrer" icone={<IconeWhats />}>Mandar pelo WhatsApp</BotaoLink>
        <Botao tom="contorno" icone={<Copy size={20} />} onClick={() => void copiar()}>Copiar mensagem</Botao>
      </div>
    </div>
  );
}

/* ---------- domínio próprio: situação e guia (opção A de 07/12/2026, regras em dominio.ts) ---------- */

const COR_DO_SELO: Record<Resumo['estado'], string> = { ok: 'bg-green-100 text-green-800', espera: 'bg-amber-100 text-amber-900', falta: 'bg-red-100 text-red-800' };

function IconeDoItem({ estado }: { estado: Item['estado'] }) {
  if (estado === 'ok') return <CheckCircle size={20} weight="fill" className="mt-px shrink-0 text-green-700" aria-label="Certo" />;
  if (estado === 'espera') return <ClockCountdown size={20} className="mt-px shrink-0 text-amber-700" aria-label="Esperando" />;
  return <XCircle size={20} weight="fill" className="mt-px shrink-0 text-red-700" aria-label="Falta" />;
}

function SituacaoDoDominio({ slug, dominio }: { slug: string; dominio: string }) {
  const [conferindo, setConferindo] = useState(true);
  const [erro, setErro] = useState('');
  const [resultado, setResultado] = useState<{ itens: Item[]; resumo: Resumo } | null>(null);

  const conferir = useCallback(async () => {
    setConferindo(true);
    setErro('');
    try {
      const [dns, servidor, site] = await Promise.all([consultarDns(dominio), conferirDominioNoGithub(slug).catch(() => null), siteResponde(dominio)]);
      setResultado(conferirDominio(dns, servidor, site));
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível conferir agora.');
    } finally {
      setConferindo(false);
    }
  }, [slug, dominio]);

  useEffect(() => { void conferir(); }, [conferir]);

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-semibold">Situação</h3>
        {resultado && !conferindo && <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-bold ${COR_DO_SELO[resultado.resumo.estado]}`}>{resultado.resumo.selo}</span>}
      </div>
      {conferindo && <p role="status" className="py-3 text-[14px] text-suave">Conferindo {dominio}...</p>}
      {erro && !conferindo && <p role="alert" className="py-2 text-[14px] font-medium text-red-700">{erro}</p>}
      {resultado && !conferindo && (
        <ul className="mt-1">
          {resultado.itens.map((item) => (
            <li key={item.nome} className="flex gap-2 border-t border-linha py-2 text-[14px] leading-snug first:border-t-0">
              <IconeDoItem estado={item.estado} />
              <span><b className="font-semibold">{item.nome}:</b> <span className="text-suave">{item.texto}</span></span>
            </li>
          ))}
        </ul>
      )}
      <Botao tom="contorno" className="mt-2 w-full" disabled={conferindo} icone={<ArrowsClockwise size={18} />} onClick={() => void conferir()}>{conferindo ? 'Conferindo...' : 'Conferir de novo'}</Botao>
    </div>
  );
}

function Copiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <button
      type="button"
      onClick={() => { void navigator.clipboard.writeText(texto).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1500); }); }}
      className="ml-1 inline-flex min-h-8 items-center gap-1 rounded-full px-2 align-middle text-[12px] font-semibold text-texto ring-1 ring-linha"
      aria-label={`Copiar ${texto}`}
    >
      {copiado ? <Check size={14} /> : <Copy size={14} />} {copiado ? 'Copiado' : 'Copiar'}
    </button>
  );
}

const Valor = ({ texto }: { texto: string }) => <span className="inline-flex max-w-full flex-wrap items-center gap-y-1"><code className="rounded bg-superficie-2 px-1 text-texto [overflow-wrap:anywhere]">{texto}</code><Copiar texto={texto} /></span>;

function GuiaDoDns({ dominio }: { dominio: string }) {
  return (
    <details className="mt-4 text-[14px] leading-relaxed">
      <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Como configurar o domínio (passo a passo)</summary>
      <div className="space-y-4 text-suave">
        <p><b className="text-texto">Antes:</b> o dono compra o domínio no registro.br, no CPF ou CNPJ dele. Combine quem vai fazer os registros: o dono, ou você com o acesso dele.</p>
        <div>
          <p className="font-semibold text-texto">1. No registro.br (painel.registro.br)</p>
          <ol className="mt-1 list-decimal space-y-2 pl-5">
            <li>Entre na conta onde o domínio foi comprado, abra <b className="text-texto">Domínios</b> e clique em <b className="text-texto">{dominio}</b>.</li>
            <li>Na parte <b className="text-texto">DNS</b>, confira que usa os <b className="text-texto">servidores do Registro.br</b>. Se estiver outro, troque para "Utilizar os servidores DNS do Registro.br" e espere alguns minutos.</li>
            <li>Clique em <b className="text-texto">Configurar zona DNS</b> (ou "Editar zona").</li>
            <li>Se já existir entrada A, AAAA ou CNAME com nome vazio ou <code className="text-texto">www</code>, apague (costuma ser de "domínio estacionado").</li>
            <li>
              Clique em <b className="text-texto">Nova entrada</b> 4 vezes: tipo <b className="text-texto">A</b>, nome <b className="text-texto">vazio</b>, e em Dados um destes endereços por vez:
              <span className="mt-1.5 flex flex-col gap-1.5">{IPS_DO_GITHUB.map((ip) => <Valor key={ip} texto={ip} />)}</span>
            </li>
            <li>
              Mais uma <b className="text-texto">Nova entrada</b>: tipo <b className="text-texto">CNAME</b>.
              <span className="mt-1.5 flex flex-col gap-1.5">
                <span>Nome: <Valor texto="www" /></span>
                <span>Dados: <Valor texto={ALVO_DO_WWW} /></span>
              </span>
            </li>
            <li>Clique em <b className="text-texto">Salvar alterações</b>. Costuma valer em minutos; às vezes leva algumas horas.</li>
          </ol>
        </div>
        <div>
          <p className="font-semibold text-texto">2. Aqui no painel</p>
          <ol className="mt-1 list-decimal space-y-2 pl-5">
            <li>Escreva o domínio no campo acima, sem https e sem www, e toque em <b className="text-texto">Salvar domínio</b>.</li>
            <li>Acompanhe a <b className="text-texto">Situação</b>: cada item fica verde quando está certo. Se algum ficar vermelho, ela diz o que corrigir no registro.br.</li>
            <li>O cadeado (https) sai em até 24 horas depois que o DNS estiver certo. Volte e toque em <b className="text-texto">Conferir de novo</b>: quando sair, o painel deixa o https obrigatório sozinho.</li>
          </ol>
        </div>
        <div>
          <p className="font-semibold text-texto">3. Para terminar</p>
          <ol className="mt-1 list-decimal space-y-2 pl-5">
            <li>Com a Situação em <b className="text-texto">Funcionando</b>, abra o site e toque em "Área da loja" no rodapé para ver o painel abrir.</li>
            <li>Anote o vencimento do domínio no cartão <b className="text-texto">Cobrança</b> (o registro.br cobra todo ano).</li>
            <li>Mande o endereço novo para o dono.</li>
          </ol>
        </div>
        <p>Não precisa mexer no Google Cloud nem no Supabase: o login das lojas passa por nossoprojeto3d.com.br.</p>
      </div>
    </details>
  );
}
