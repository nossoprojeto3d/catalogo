import { ArrowLeft, ArrowSquareOut, ArrowsClockwise, Buildings, CheckCircle, Copy, Plus } from '@phosphor-icons/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Botao, BotaoLink, IconeWhats } from '../components/Botoes';
import { CAMPO, ROTULO } from './estilos';
import { criarLoja, enderecoDoNome, listarLojas, siteDaLoja, type Loja, type LojaCriada, type LojaNova } from './nuvem';

// Tela Lojas do administrador (opção A de 29/11/2026): lista das lojas e botão que abre a ficha de loja nova.
type Modo = { tipo: 'lista' } | { tipo: 'nova' } | { tipo: 'criada'; loja: LojaCriada & LojaNova };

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
          {lojas.map((l) => <LinhaLoja key={l.slug} loja={l} />)}
        </ul>
      )}
    </main>
  );
}

const LINK = 'inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-semibold ring-1 ring-texto/20 hover:ring-texto/50';

function LinhaLoja({ loja }: { loja: Loja }) {
  const site = siteDaLoja(loja.slug);
  return (
    <li className="py-4">
      <p className="truncate text-[17px] font-semibold">{loja.nome}</p>
      <p className="truncate text-[14px] text-suave">/{loja.slug} · {loja.dono_email}</p>
      {!loja.dono_id && <p className="mt-1 text-[14px] font-medium text-acento-escuro">O dono ainda não entrou no painel.</p>}
      <p className="mt-2 flex flex-wrap gap-2">
        <a href={site} target="_blank" rel="noreferrer" className={LINK}><ArrowSquareOut size={18} /> Ver site</a>
        <a href={`${site}painel/`} target="_blank" rel="noreferrer" className={LINK}><ArrowSquareOut size={18} /> Painel</a>
      </p>
    </li>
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
