import { ArrowLeft, ArrowSquareOut, ArrowsClockwise, Buildings, CaretRight, CheckCircle, Copy, Lock, LockOpen, Plus, Trash } from '@phosphor-icons/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Botao, BotaoLink, IconeWhats } from '../components/Botoes';
import { CAMPO, ROTULO } from './estilos';
import { apagarLoja, bloquearLoja, criarLoja, enderecoDoNome, listarLojas, mudarDominio, siteDaLoja, type Loja, type LojaCriada, type LojaNova } from './nuvem';

// Tela Lojas do administrador (opção A de 29/11/2026): lista das lojas e botão que abre a ficha de loja nova.
// Tocar numa loja abre a ficha dela (opção B de 29/11/2026): links, domínio, bloqueio e, separado, apagar.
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
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [modo, setModo] = useState<Modo>({ tipo: 'lista' });

  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      setLojas(await listarLojas());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar as lojas.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const irPara = (novo: Modo) => { setModo(novo); scrollTo(0, 0); };

  if (modo.tipo === 'nova') {
    return (
      <FichaLoja
        voltar={() => irPara({ tipo: 'lista' })}
        criada={(loja) => { irPara({ tipo: 'criada', loja }); void recarregar(); }}
      />
    );
  }
  if (modo.tipo === 'criada') return <LojaPronta loja={modo.loja} voltar={() => irPara({ tipo: 'lista' })} />;
  if (modo.tipo === 'loja') {
    const loja = lojas.find((l) => l.slug === modo.slug);
    if (loja) {
      return (
        <FichaDaLoja
          loja={loja}
          voltar={() => irPara({ tipo: 'lista' })}
          mudou={(nova) => setLojas((todas) => todas.map((l) => (l.slug === nova.slug ? nova : l)))}
          apagada={() => { setLojas((todas) => todas.filter((l) => l.slug !== loja.slug)); irPara({ tipo: 'lista' }); }}
        />
      );
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-3 md:px-6">
      <div className="flex items-center justify-between">
        <button type="button" onClick={voltar} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold">
          <ArrowLeft size={20} /> Voltar
        </button>
        <button type="button" onClick={() => void recarregar()} disabled={carregando} className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-medium text-suave disabled:opacity-50">
          <ArrowsClockwise size={18} className={carregando ? 'animate-spin motion-reduce:animate-none' : ''} /> Atualizar
        </button>
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <div>
          <h1 className="titulo text-[28px]">Lojas{lojas.length ? <span className="tabular-nums text-suave"> ({lojas.length})</span> : null}</h1>
          <p className="mt-1 text-[15px] leading-relaxed text-suave">Cada loja tem um só dono, que entra com o Gmail dele.</p>
        </div>
      </div>
      <Botao className="mt-4 w-full sm:w-auto" icone={<Plus size={20} weight="bold" />} onClick={() => irPara({ tipo: 'nova' })}>Nova loja</Botao>

      {erro ? (
        <p role="alert" className="mt-8 text-center text-[15px] text-suave">{erro}</p>
      ) : carregando && !lojas.length ? (
        <p role="status" className="mt-8 text-center text-[15px] text-suave">Carregando...</p>
      ) : (
        <ul className="mt-4 divide-y divide-linha">
          {lojas.map((l) => <LinhaLoja key={l.slug} loja={l} abrir={() => irPara({ tipo: 'loja', slug: l.slug })} />)}
        </ul>
      )}
    </main>
  );
}

const LINK = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold ring-1 ring-texto/20 hover:ring-texto/50';
const LOJA_DA_CASA = 'catalogo';
const endereco = (l: Loja) => siteDaLoja(l).replace(/^https:\/\//, '').replace(/\/$/, '');

function Selo({ loja }: { loja: Loja }) {
  if (loja.bloqueada) return <span className="shrink-0 rounded-full bg-red-100 px-2.5 py-0.5 text-[13px] font-semibold text-red-800">Bloqueada</span>;
  if (!loja.dono_id) return <span className="shrink-0 rounded-full bg-superficie-2 px-2.5 py-0.5 text-[13px] font-medium text-suave">Dono não entrou</span>;
  return null;
}

function LinhaLoja({ loja, abrir }: { loja: Loja; abrir: () => void }) {
  return (
    <li>
      <button type="button" onClick={abrir} className="flex w-full items-center gap-3 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[17px] font-semibold">{loja.nome}</span>
            <Selo loja={loja} />
          </span>
          <span className="block truncate text-[14px] text-suave">{endereco(loja)} · {loja.dono_email}</span>
        </span>
        <CaretRight size={18} className="shrink-0 text-suave" aria-hidden />
      </button>
    </li>
  );
}

/* ---------- ficha de uma loja que já existe ---------- */

const BLOCO = 'mt-4 rounded-2xl bg-superficie p-4 ring-1 ring-linha md:p-5';
// Endereços do GitHub Pages para o DNS do domínio próprio.
const IPS_DO_GITHUB = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];

function FichaDaLoja({ loja, voltar, mudou, apagada }: { loja: Loja; voltar: () => void; mudou: (l: Loja) => void; apagada: () => void }) {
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
      toast.success(r.dominio ? `Domínio ligado. O site passa para ${r.dominio} em 1 a 2 minutos; o cadeado (https) sai em até 24 horas.` : 'Domínio tirado. A loja volta para o endereço da Nosso Projeto em 1 a 2 minutos.');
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
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-3 md:px-6">
      <button type="button" onClick={voltar} disabled={!!ocupado} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold disabled:opacity-50">
        <ArrowLeft size={20} /> Lojas
      </button>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <h1 className="titulo text-[28px]">{loja.nome}</h1>
        <Selo loja={loja} />
      </div>

      <section className={BLOCO}>
        <dl className="grid gap-3 text-[15px]">
          <div><dt className="text-[13px] text-suave">Site</dt><dd className="break-all font-medium">{endereco(loja)}</dd></div>
          <div><dt className="text-[13px] text-suave">Gmail do dono</dt><dd className="break-all font-medium">{loja.dono_email}{!loja.dono_id && <span className="font-normal text-suave"> (ainda não entrou)</span>}</dd></div>
        </dl>
        <p className="mt-4 flex flex-wrap gap-2">
          <a href={site} target="_blank" rel="noreferrer" className={LINK}><ArrowSquareOut size={18} /> Ver site</a>
          <a href={`${site}painel/`} target="_blank" rel="noreferrer" className={LINK}><ArrowSquareOut size={18} /> Painel</a>
        </p>
      </section>

      {!daCasa && (
        <>
          <section className={BLOCO}>
            <h2 className="text-[17px] font-semibold">Domínio próprio</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-suave">Opcional, pago pelo dono. Sem domínio, a loja fica em nossoprojeto3d.com.br/{loja.slug}.</p>
            <label className={`${ROTULO} mt-3`}>Domínio
              <input className={`${CAMPO} mt-1.5 font-normal`} placeholder="lojadolucca.com.br" value={dominio} onChange={(e) => { setDominio(e.target.value); setErroDominio(''); }} autoCapitalize="none" autoComplete="off" spellCheck={false} inputMode="url" disabled={!!ocupado} />
            </label>
            {erroDominio && <p role="alert" className="mt-2 text-[15px] font-medium text-red-700">{erroDominio}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <Botao className="flex-1 sm:flex-none" disabled={!!ocupado || !dominio.trim() || dominio.trim() === loja.dominio} onClick={() => void salvarDominio(dominio)}>{ocupado === 'dominio' ? 'Salvando...' : 'Salvar domínio'}</Botao>
              {loja.dominio && <Botao tom="contorno" className="flex-1 sm:flex-none" disabled={!!ocupado} onClick={() => void salvarDominio('')}>Tirar domínio</Botao>}
            </div>
            <details className="mt-4 text-[14px] leading-relaxed">
              <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Como configurar o DNS (registro.br)</summary>
              <ol className="list-decimal space-y-2 pl-5 text-suave">
                <li>No registro.br, abra o domínio, vá em DNS e escolha "Editar zona".</li>
                <li>Crie 4 registros do tipo <b className="text-texto">A</b>, com o nome vazio, um para cada endereço: {IPS_DO_GITHUB.map((ip, i) => <span key={ip}><code className="text-texto">{ip}</code>{i < IPS_DO_GITHUB.length - 1 ? ', ' : '.'}</span>)}</li>
                <li>Crie um registro <b className="text-texto">CNAME</b> com o nome <code className="text-texto">www</code> apontando para <code className="text-texto">nossoprojeto3d.github.io</code>.</li>
                <li>Salve o domínio aqui. O site muda em 1 a 2 minutos; o cadeado (https) sai em até 24 horas.</li>
                <li>Me avise para liberar o domínio no login do Google do painel.</li>
              </ol>
            </details>
          </section>

          <section className={BLOCO}>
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

          <section className="mt-8 rounded-2xl p-4 ring-2 ring-red-200 md:p-5">
            <h2 className="text-[17px] font-semibold text-red-800">Zona de perigo</h2>
            <p className="mt-1 text-[14px] leading-relaxed text-suave">Apagar tira o site do ar e apaga produtos, fotos e o cadastro do dono. Não tem volta.</p>
            <label className={`${ROTULO} mt-3`}>Para confirmar, escreva <span className="font-bold">{loja.slug}</span>
              <input className={`${CAMPO} mt-1.5 font-normal`} value={confirmacao} onChange={(e) => { setConfirmacao(e.target.value); setErroApagar(''); }} autoCapitalize="none" autoComplete="off" spellCheck={false} disabled={!!ocupado} />
            </label>
            {erroApagar && <p role="alert" className="mt-2 text-[15px] font-medium text-red-700">{erroApagar}</p>}
            <button type="button" disabled={!!ocupado || confirmacao.trim().toLowerCase() !== loja.slug} onClick={() => void apagar()} className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-red-700 px-5 text-[16px] font-semibold text-white transition-[scale] active:scale-[0.98] disabled:opacity-40 sm:w-auto">
              <Trash size={20} /> {ocupado === 'apagar' ? 'Apagando...' : 'Apagar loja'}
            </button>
          </section>
        </>
      )}
    </main>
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
    <main className="mx-auto w-full max-w-md px-4 pb-16 pt-3 md:px-6">
      <button type="button" onClick={voltar} disabled={criando} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold disabled:opacity-50">
        <ArrowLeft size={20} /> Lojas
      </button>
      <h1 className="titulo mt-2 text-[28px]">Nova loja</h1>
      <p className="mt-1 text-[15px] leading-relaxed text-suave">Cria o site e o painel da loja. O dono entra com o Gmail abaixo e já cai no painel dele.</p>

      <form onSubmit={(e) => void enviar(e)} className="mt-5 space-y-5" noValidate>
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

        {erro && <p role="alert" className="text-[15px] font-medium text-red-700">{erro}</p>}
        <Botao type="submit" className="w-full" disabled={criando}>{criando ? 'Criando a loja...' : 'Criar loja'}</Botao>
        {criando && <p role="status" className="text-center text-[14px] text-suave">Pode levar até 1 minuto. Não feche esta tela.</p>}
      </form>
    </main>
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
    <main className="mx-auto w-full max-w-md px-4 pb-16 pt-3 md:px-6">
      <button type="button" onClick={voltar} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold">
        <ArrowLeft size={20} /> Lojas
      </button>
      <CheckCircle size={40} weight="fill" className="mt-3 text-acento-escuro" aria-hidden />
      <h1 className="titulo mt-2 text-[28px]">{loja.nome} criada</h1>
      <p className="mt-1 text-[15px] leading-relaxed text-suave">O site fica pronto em 1 a 2 minutos. Mande os links para o dono:</p>
      <p className="mt-4 whitespace-pre-line rounded-2xl bg-superficie p-4 text-[15px] leading-relaxed ring-1 ring-linha">{mensagem}</p>
      <div className="mt-4 flex flex-col gap-3">
        <BotaoLink href={`https://wa.me/${loja.whatsapp}?text=${encodeURIComponent(mensagem)}`} target="_blank" rel="noreferrer" icone={<IconeWhats />}>Mandar pelo WhatsApp</BotaoLink>
        <Botao tom="contorno" icone={<Copy size={20} />} onClick={() => void copiar()}>Copiar mensagem</Botao>
      </div>
    </main>
  );
}
