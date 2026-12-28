import { ArrowLeft, ArrowsClockwise, Bell, Check, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { decidir, listarMembros, primeiroNome, type Membro, type Situacao } from './nuvem';

/* ---------- dados ---------- */

export function useCadastros(ativo: boolean) {
  const [membros, setMembros] = useState<Membro[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const recarregar = useCallback(async () => {
    if (!ativo) return;
    setCarregando(true);
    setErro('');
    try {
      setMembros(await listarMembros());
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Não foi possível carregar os cadastros.');
    } finally {
      setCarregando(false);
    }
  }, [ativo]);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const mudar = useCallback(async (m: Membro, nova: Situacao) => {
    try {
      const atualizado = await decidir(m.user_id, nova);
      setMembros((lista) => lista.map((x) => (x.user_id === m.user_id ? atualizado : x)));
      const quem = primeiroNome(m);
      toast.success(nova === 'aprovado' ? `${quem} já pode entrar no painel.` : nova === 'recusado' ? `Acesso de ${quem} recusado.` : `${quem} voltou para pendentes.`);
    } catch (falha) {
      toast.error(falha instanceof Error ? falha.message : 'Não foi possível salvar a decisão.');
    }
  }, []);

  const pendentes = membros.filter((m) => m.situacao === 'pendente');
  return { membros, pendentes, carregando, erro, recarregar, mudar };
}

/* ---------- peças pequenas ---------- */

function Avatar({ m, tamanho = 'size-11' }: { m: Membro; tamanho?: string }) {
  const [falhou, setFalhou] = useState(false);
  if (m.foto && !falhou) {
    return <img src={m.foto} alt="" referrerPolicy="no-referrer" onError={() => setFalhou(true)} className={`${tamanho} shrink-0 rounded-full bg-superficie-2 object-cover`} />;
  }
  return <span aria-hidden className={`${tamanho} grid shrink-0 place-items-center rounded-full bg-acento text-[17px] font-bold text-sobre-acento`}>{primeiroNome(m).charAt(0).toUpperCase()}</span>;
}

export function haQuanto(data: string): string {
  const minutos = Math.max(0, Math.round((Date.now() - new Date(data).getTime()) / 60000));
  if (minutos < 1) return 'agora';
  if (minutos < 60) return `há ${minutos} min`;
  const horas = Math.round(minutos / 60);
  if (horas < 24) return `há ${horas} h`;
  const dias = Math.round(horas / 24);
  return dias === 1 ? 'ontem' : `há ${dias} dias`;
}

const BOTAO = 'flex-1 sm:flex-none inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-[background-color,scale] active:scale-[0.97] disabled:opacity-50';
const SIM = `${BOTAO} bg-acento text-sobre-acento hover:bg-acento-forte`;
const NAO = `${BOTAO} bg-superficie text-texto ring-1 ring-texto/20 hover:ring-texto/50`;

function Acoes({ m, mudar }: { m: Membro; mudar: (m: Membro, nova: Situacao) => Promise<void> }) {
  const [ocupado, setOcupado] = useState(false);
  const fazer = async (nova: Situacao) => { setOcupado(true); await mudar(m, nova); setOcupado(false); };
  if (m.situacao === 'pendente') {
    return (
      <>
        <button type="button" className={NAO} disabled={ocupado} onClick={() => void fazer('recusado')} aria-label={`Recusar ${m.nome || m.email}`}><X size={18} /> Recusar</button>
        <button type="button" className={SIM} disabled={ocupado} onClick={() => void fazer('aprovado')} aria-label={`Aprovar ${m.nome || m.email}`}><Check size={18} weight="bold" /> Aprovar</button>
      </>
    );
  }
  if (m.admin) return <span className="text-[14px] font-medium text-suave">Administrador</span>;
  if (m.situacao === 'aprovado') return <button type="button" className={NAO} disabled={ocupado} onClick={() => void fazer('recusado')}>Tirar acesso</button>;
  return <button type="button" className={SIM} disabled={ocupado} onClick={() => void fazer('aprovado')}>Aprovar</button>;
}

function Linha({ m, mudar }: { m: Membro; mudar: (m: Membro, nova: Situacao) => Promise<void> }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
      <Avatar m={m} />
      {/* No celular os botões descem para a linha de baixo e o nome fica inteiro. */}
      <span className="min-w-0 flex-1 basis-[calc(100%-56px)] sm:basis-0">
        <span className="block truncate text-[16px] font-semibold">{m.nome || primeiroNome(m)}</span>
        <span className="block truncate text-[14px] text-suave">{m.email} · {m.situacao === 'pendente' ? `pediu ${haQuanto(m.criado_em)}` : haQuanto(m.decidido_em ?? m.criado_em)}</span>
      </span>
      <span className="flex w-full gap-2 pl-14 sm:w-auto sm:pl-0"><Acoes m={m} mudar={mudar} /></span>
    </li>
  );
}

/* ---------- sino do topo ---------- */

export function Sino({ pendentes, abrir }: { pendentes: number; abrir: () => void }) {
  return (
    <button type="button" onClick={abrir} className="relative grid size-11 place-items-center rounded-full" aria-label={pendentes ? `Cadastros: ${pendentes} pedido${pendentes > 1 ? 's' : ''} de acesso` : 'Cadastros'}>
      <Bell size={22} />
      {pendentes > 0 && (
        <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[12px] font-bold leading-5 text-white tabular-nums">{pendentes}</span>
      )}
    </button>
  );
}

/* ---------- aviso no topo da lista de peças ---------- */

const NO_AVISO = 3;

export function AvisoPedidos({ pendentes, mudar, verTodos }: { pendentes: Membro[]; mudar: (m: Membro, nova: Situacao) => Promise<void>; verTodos: () => void }) {
  if (!pendentes.length) return null;
  const sobra = pendentes.length - NO_AVISO;
  return (
    <section aria-label="Pedidos de acesso" className="mx-auto w-full max-w-5xl px-4 pt-4 md:px-6">
      <div className="rounded-2xl bg-superficie px-4 pt-3 ring-2 ring-acento">
        <h2 className="flex items-center gap-2 text-[16px] font-bold">
          <Bell size={20} weight="fill" className="text-acento-escuro" />
          {pendentes.length === 1 ? '1 pedido de acesso' : `${pendentes.length} pedidos de acesso`}
        </h2>
        <ul className="divide-y divide-linha">
          {pendentes.slice(0, NO_AVISO).map((m) => <Linha key={m.user_id} m={m} mudar={mudar} />)}
        </ul>
        <button type="button" onClick={verTodos} className="min-h-11 w-full border-t border-linha text-[15px] font-semibold text-acento-escuro underline-offset-2 hover:underline">
          {sobra > 0 ? `Ver mais ${sobra} e todos os cadastros` : 'Ver todos os cadastros'}
        </button>
      </div>
    </section>
  );
}

/* ---------- tela de cadastros ---------- */

const GRUPOS: { valor: Situacao; nome: string; vazio: string }[] = [
  { valor: 'pendente', nome: 'Pendentes', vazio: 'Nenhum pedido esperando. Quem entrar com o Google pela primeira vez aparece aqui.' },
  { valor: 'aprovado', nome: 'Aprovados', vazio: 'Ninguém aprovado ainda.' },
  { valor: 'recusado', nome: 'Recusados', vazio: 'Ninguém recusado.' },
];

type Cadastros = ReturnType<typeof useCadastros>;

export function TelaCadastros({ cadastros, voltar }: { cadastros: Cadastros; voltar: () => void }) {
  const { membros, carregando, erro, recarregar, mudar } = cadastros;
  const [grupo, setGrupo] = useState<Situacao>('pendente');
  const atual = GRUPOS.find((g) => g.valor === grupo)!;
  const lista = membros.filter((m) => m.situacao === grupo);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-3 md:px-6">
      <div className="flex items-center justify-between">
        <button type="button" onClick={voltar} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-semibold">
          <ArrowLeft size={20} /> Voltar
        </button>
        <button type="button" onClick={() => void recarregar()} disabled={carregando} className="-mr-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-medium text-suave disabled:opacity-50">
          <ArrowsClockwise size={18} className={carregando ? 'animate-spin motion-reduce:animate-none' : ''} /> Atualizar
        </button>
      </div>
      <h1 className="titulo mt-2 text-[28px]">Cadastros</h1>
      <p className="mt-1 text-[15px] leading-relaxed text-suave">Só quem você aprovar consegue abrir o painel.</p>

      <div role="tablist" aria-label="Situação" className="mt-4 flex rounded-full bg-superficie p-1 ring-1 ring-linha md:w-fit">
        {GRUPOS.map((g) => {
          const n = membros.filter((m) => m.situacao === g.valor).length;
          return (
            <button key={g.valor} type="button" role="tab" aria-selected={grupo === g.valor} onClick={() => setGrupo(g.valor)} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full px-1 text-[15px] font-semibold md:flex-none md:px-6 ${grupo === g.valor ? 'bg-acento text-sobre-acento' : 'text-texto'}`}>
              {g.nome}<span className="tabular-nums opacity-70">{n ? ` ${n}` : ''}</span>
            </button>
          );
        })}
      </div>

      {erro ? (
        <p role="alert" className="mt-8 text-center text-[15px] text-suave">{erro}</p>
      ) : carregando && !membros.length ? (
        <p role="status" className="mt-8 text-center text-[15px] text-suave">Carregando...</p>
      ) : lista.length ? (
        <ul className="mt-2 divide-y divide-linha">{lista.map((m) => <Linha key={m.user_id} m={m} mudar={mudar} />)}</ul>
      ) : (
        <p className="mt-8 text-center text-[15px] leading-relaxed text-suave">{atual.vazio}</p>
      )}
    </main>
  );
}
