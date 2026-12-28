import { ArrowLeft, ArrowsClockwise, ArrowSquareOut, Check, Warning } from '@phosphor-icons/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Botao, BotaoLink, IconeWhats } from '../components/Botoes';
import { haQuanto } from './Cadastros';
import { explicar } from './erros';
import { listarErros, resolverErro, siteDaLoja, type ErroDaLoja } from './nuvem';

/* ---------- dono da loja: aviso com o WhatsApp ---------- */

// `avisado`: o erro já chegou ao painel do administrador.
export function AvisoDeFalha({ whatsapp, avisado, fechar }: { whatsapp: string; avisado: boolean; fechar: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={fechar} aria-labelledby="falha-titulo" className="m-auto w-[calc(100%-32px)] max-w-md rounded-3xl bg-superficie p-6 text-texto backdrop:bg-texto/40">
      <h2 id="falha-titulo" className="titulo text-[24px] leading-tight">Não deu para salvar agora</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-suave">
        O que você preencheu continua nesta tela, então não feche a página. Fale com a Nosso Projeto 3D, que a gente resolve para você.
      </p>
      <p role="status" className="mt-2 text-[15px] font-semibold">{avisado && 'Já recebemos o aviso deste problema.'}</p>
      <BotaoLink className="mt-5 w-full" icone={<IconeWhats />} href={whatsapp} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</BotaoLink>
      <Botao tom="contorno" className="mt-2 w-full" onClick={() => ref.current?.close()}>Voltar para a tela</Botao>
    </dialog>
  );
}

/* ---------- administrador: dados ---------- */

const INTERVALO = 60_000;

export function useErros(ativo: boolean) {
  const [erros, setErros] = useState<ErroDaLoja[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [falha, setFalha] = useState('');

  const recarregar = useCallback(async () => {
    if (!ativo) return;
    setCarregando(true);
    try {
      setErros(await listarErros());
      setFalha('');
    } catch (e) {
      setFalha(e instanceof Error ? e.message : 'Não foi possível carregar os erros.');
    } finally {
      setCarregando(false);
    }
  }, [ativo]);

  // Com o painel aberto, confere a cada minuto e quando a aba volta para a frente.
  useEffect(() => {
    if (!ativo) return;
    void recarregar();
    const conferir = () => { if (document.visibilityState === 'visible') void recarregar(); };
    const relogio = setInterval(conferir, INTERVALO);
    document.addEventListener('visibilitychange', conferir);
    return () => { clearInterval(relogio); document.removeEventListener('visibilitychange', conferir); };
  }, [ativo, recarregar]);

  const resolver = useCallback(async (e: ErroDaLoja) => {
    try {
      const resolvido_em = await resolverErro(e.id);
      setErros((lista) => lista.map((x) => (x.id === e.id ? { ...x, resolvido_em } : x)));
      toast.success('Erro marcado como resolvido.');
    } catch (f) {
      toast.error(f instanceof Error ? f.message : 'Não foi possível marcar como resolvido.');
    }
  }, []);

  return { erros, abertos: erros.filter((e) => !e.resolvido_em), carregando, falha, recarregar, resolver };
}

type Erros = ReturnType<typeof useErros>;

/* ---------- administrador: alerta e lista ---------- */

const BOTAO = 'inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-[15px] font-semibold transition-[background-color,scale] active:scale-[0.97] disabled:opacity-50 sm:flex-none';

function Linha({ e, resolver }: { e: ErroDaLoja; resolver: Erros['resolver'] }) {
  const [ocupado, setOcupado] = useState(false);
  const { titulo, fazer } = explicar(e.motivo);
  const loja = e.loja?.nome ?? e.slug;
  return (
    <li className="py-4">
      <p className="text-[16px] font-bold">{loja}</p>
      <p className="mt-0.5 text-[15px] font-semibold">{titulo}{e.status ? ` (${e.status})` : ''}</p>
      {!e.resolvido_em && <p className="mt-1 text-[15px] leading-relaxed">{fazer}</p>}
      <p className="mt-1 text-[14px] leading-relaxed text-suave [overflow-wrap:anywhere]">
        {[e.nome, haQuanto(e.ultimo_em), e.vezes > 1 ? `${e.vezes} vezes` : '', e.tela, e.aparelho].filter(Boolean).join(' · ')}
      </p>
      {e.resolvido_em ? (
        <p className="mt-1 text-[14px] text-suave">Resolvido {haQuanto(e.resolvido_em)}</p>
      ) : (
        <div className="mt-3 flex gap-2">
          <a href={`${siteDaLoja({ slug: e.slug, dominio: e.loja?.dominio })}painel/`} target="_blank" rel="noopener noreferrer" aria-label={`Abrir o painel de ${loja}`} className={`${BOTAO} bg-superficie text-texto ring-1 ring-texto/20 hover:ring-texto/50`}>
            <ArrowSquareOut size={18} /> Abrir painel
          </a>
          <button type="button" disabled={ocupado} aria-label={`Marcar o erro de ${loja} como resolvido`} onClick={async () => { setOcupado(true); await resolver(e); setOcupado(false); }} className={`${BOTAO} bg-acento text-sobre-acento hover:bg-acento-forte`}>
            <Check size={18} weight="bold" /> Resolvido
          </button>
        </div>
      )}
    </li>
  );
}

export function BotaoErros({ abertos, abrir }: { abertos: number; abrir: () => void }) {
  return (
    <button type="button" onClick={abrir} className={`relative size-11 place-items-center rounded-full ${abertos ? 'grid' : 'hidden sm:grid'}`} aria-label={abertos ? `Erros nas lojas: ${abertos}` : 'Erros nas lojas'}>
      <Warning size={22} />
      {abertos > 0 && <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[12px] font-bold leading-5 text-white tabular-nums">{abertos}</span>}
    </button>
  );
}

const NO_AVISO = 2;

export function AlertaDeErros({ erros, verTodos }: { erros: Erros; verTodos: () => void }) {
  const { abertos, resolver } = erros;
  if (!abertos.length) return null;
  const sobra = abertos.length - NO_AVISO;
  return (
    <section aria-label="Erros nas lojas" className="mx-auto w-full max-w-5xl px-4 pt-4 md:px-6">
      <div className="rounded-2xl bg-superficie px-4 pt-3 ring-2 ring-red-600">
        <h2 className="flex items-center gap-2 text-[16px] font-bold">
          <Warning size={20} weight="fill" className="text-red-600" />
          {abertos.length === 1 ? 'Uma loja teve um erro no painel' : `${abertos.length} erros nas lojas`}
        </h2>
        <ul className="divide-y divide-linha">{abertos.slice(0, NO_AVISO).map((e) => <Linha key={e.id} e={e} resolver={resolver} />)}</ul>
        <button type="button" onClick={verTodos} className="min-h-11 w-full border-t border-linha text-[15px] font-semibold text-acento-escuro underline-offset-2 hover:underline">
          {sobra > 0 ? `Ver mais ${sobra} e o histórico` : 'Ver o histórico de erros'}
        </button>
      </div>
    </section>
  );
}

export function TelaErros({ erros: dados, voltar }: { erros: Erros; voltar: () => void }) {
  const { erros, abertos, carregando, falha, recarregar, resolver } = dados;
  const resolvidos = erros.filter((e) => e.resolvido_em);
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
      <h1 className="titulo mt-2 text-[28px]">Erros nas lojas</h1>
      <p className="mt-1 text-[15px] leading-relaxed text-suave">Só você vê esta tela. O dono da loja recebe um aviso simples com o seu WhatsApp.</p>
      {falha && <p role="alert" className="mt-4 text-[15px] text-red-700">{falha}</p>}
      {abertos.length ? (
        <ul className="mt-2 divide-y divide-linha">{abertos.map((e) => <Linha key={e.id} e={e} resolver={resolver} />)}</ul>
      ) : !falha && <p className="mt-6 text-[15px] text-suave">{carregando && !erros.length ? 'Carregando...' : 'Nenhum erro em aberto.'}</p>}
      {resolvidos.length > 0 && (
        <>
          <h2 className="mt-8 text-[18px] font-bold">Resolvidos</h2>
          <ul className="divide-y divide-linha">{resolvidos.map((e) => <Linha key={e.id} e={e} resolver={resolver} />)}</ul>
        </>
      )}
    </main>
  );
}
