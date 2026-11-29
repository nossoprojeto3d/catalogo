import { ArrowLeft, ArrowsClockwise, HourglassMedium, SignOut } from '@phosphor-icons/react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Camadas, Logo } from '../components/Botoes';
import { aplicarMarca, aplicarMarcaLembrada, completarMarca, marca } from '../lib/marca';
import { Painel } from './Painel';
import { criarNonce, entrarComGoogle, entrarComTokenDoGoogle, entrarNaLoja, ID_CLIENTE_GOOGLE, lerSessao, nuvem, primeiroNome, sairDaConta, type Entrada, type Membro } from './nuvem';

// Porta do painel: login com o Google e aprovação do administrador antes de chegar à chave do GitHub.
type Estado =
  | { tipo: 'carregando' }
  | { tipo: 'entrar'; erro?: string }
  | { tipo: 'erro'; mensagem: string }
  | ({ tipo: 'membro' } & Entrada);

export type Conta = { membro: Membro; sair: () => Promise<void> };

// Se o login voltou do Google com erro (ex.: cadastro recusado), mostra o aviso uma vez e limpa o endereço.
// Lido ao carregar o módulo, antes do supabase-js limpar o endereço.
const ERRO_DA_VOLTA = new URLSearchParams(location.search || location.hash.slice(1)).get('error')
  ? 'O login não foi concluído. Tente de novo ou fale com o dono da loja.'
  : undefined;
let erroMostrado = false;
function erroDaVolta(): string | undefined {
  if (!ERRO_DA_VOLTA) return undefined;
  if (!erroMostrado) history.replaceState(null, '', location.pathname);
  erroMostrado = true;
  return ERRO_DA_VOLTA;
}

export function Portao() {
  const [estado, setEstado] = useState<Estado>({ tipo: 'carregando' });
  const [nomeLoja, setNomeLoja] = useState(() => { aplicarMarcaLembrada({ titulo: false }); return marca().nome; });

  // A entrada mostra a logo, o nome e as cores da loja, lidos do catálogo publicado.
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}catalogo.json`, { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((arquivo) => {
        if (!arquivo) return;
        aplicarMarca(arquivo.marca, { titulo: false });
        setNomeLoja(completarMarca(arquivo.marca).nome);
      })
      .catch(() => { /* fica a marca lembrada */ });
  }, []);

  const conferir = useCallback(async () => {
    setEstado({ tipo: 'carregando' });
    try {
      if (!(await lerSessao())) return setEstado({ tipo: 'entrar', erro: erroDaVolta() });
      setEstado({ tipo: 'membro', ...(await entrarNaLoja()) });
    } catch (falha) {
      setEstado({ tipo: 'erro', mensagem: falha instanceof Error ? falha.message : 'Algo deu errado. Tente de novo.' });
    }
  }, []);

  useEffect(() => {
    void conferir();
    // Outra aba saiu da conta: esta volta para a entrada.
    const { data } = nuvem.auth.onAuthStateChange((evento) => { if (evento === 'SIGNED_OUT') setEstado({ tipo: 'entrar' }); });
    return () => data.subscription.unsubscribe();
  }, [conferir]);

  const sair = useCallback(async () => {
    await sairDaConta();
    setEstado({ tipo: 'entrar' });
  }, []);

  if (estado.tipo === 'membro' && estado.membro.situacao === 'aprovado' && estado.pode) {
    return <Painel conta={{ membro: estado.membro, sair }} />;
  }

  return (
    <Entrada nomeLoja={nomeLoja}>
      {estado.tipo === 'carregando' && <p role="status" className="py-6 text-center text-[15px] text-suave">Conferindo o seu acesso...</p>}
      {estado.tipo === 'entrar' && <Entrar erro={estado.erro} falhar={(erro) => setEstado({ tipo: 'entrar', erro })} entrou={() => void conferir()} />}
      {estado.tipo === 'erro' && (
        <>
          <h1 className="titulo text-[26px]">Sem conexão</h1>
          <p role="alert" className="mt-2 text-[15px] leading-relaxed text-suave">{estado.mensagem}</p>
          <BotaoGrande onClick={() => void conferir()} icone={<ArrowsClockwise size={20} />}>Tentar de novo</BotaoGrande>
          <BotaoSair sair={sair} />
        </>
      )}
      {estado.tipo === 'membro' && <Aguardando membro={estado.membro} outraLoja={estado.membro.situacao === 'aprovado' && !estado.bloqueada} bloqueada={!!estado.bloqueada} conferir={() => void conferir()} sair={sair} />}
    </Entrada>
  );
}

/* ---------- moldura da entrada (opção B) ---------- */

function Entrada({ nomeLoja, children }: { nomeLoja: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-fundo text-texto">
      <header className="relative overflow-hidden bg-barra px-4 pb-10 pt-[calc(env(safe-area-inset-top)+16px)] text-sobre-barra">
        <a href={import.meta.env.BASE_URL} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-medium">
          <ArrowLeft size={20} /> Catálogo
        </a>
        <div className="mx-auto mt-4 flex max-w-md flex-col items-center text-center">
          <Logo className="h-20" />
          <p className="titulo mt-4 text-[22px] leading-tight">{nomeLoja}</p>
        </div>
        <Camadas canto="baixo" />
      </header>
      <main className="mx-auto -mt-5 w-full max-w-md flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+32px)]">
        <div className="relative rounded-3xl bg-superficie p-6 shadow-[0_8px_30px_rgb(0_0_0/0.08)] ring-1 ring-linha">{children}</div>
      </main>
    </div>
  );
}

function BotaoGrande({ icone, children, ...props }: React.ComponentProps<'button'> & { icone: ReactNode }) {
  return (
    <button
      type="button"
      className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full bg-superficie px-5 text-[16px] font-semibold text-texto ring-1 ring-texto/25 transition-[box-shadow,scale] duration-200 hover:ring-texto/60 active:scale-[0.98] disabled:opacity-60"
      {...props}
    >
      {icone}
      <span>{children}</span>
    </button>
  );
}

function BotaoSair({ sair }: { sair: () => Promise<void> }) {
  return (
    <button type="button" onClick={() => void sair()} className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 text-[15px] font-medium text-suave">
      <SignOut size={18} /> Sair e usar outra conta
    </button>
  );
}

// "G" do Google nas cores oficiais (guia de marca do botão de login).
const LogoGoogle = () => (
  <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

/* ---------- botão oficial do Google ---------- */

type Gis = {
  accounts: {
    id: {
      initialize: (opcoes: Record<string, unknown>) => void;
      renderButton: (onde: HTMLElement, opcoes: Record<string, unknown>) => void;
    };
  };
};
declare global { interface Window { google?: Gis } }

let scriptDoGoogle: Promise<Gis> | null = null;
function carregarGoogle(): Promise<Gis> {
  scriptDoGoogle ??= new Promise<Gis>((ok, erro) => {
    if (window.google?.accounts?.id) return ok(window.google);
    const tag = document.createElement('script');
    tag.src = 'https://accounts.google.com/gsi/client';
    tag.async = true;
    tag.onload = () => (window.google ? ok(window.google) : erro(new Error('sem google')));
    tag.onerror = () => { scriptDoGoogle = null; erro(new Error('sem google')); };
    document.head.appendChild(tag);
  });
  return scriptDoGoogle;
}

// Desenha o botão do Google (o próprio Google desenha, no padrão dele). Se o script do Google não
// carregar (bloqueador, rede), cai no login antigo, por redirecionamento.
function BotaoDoGoogle({ falhar, entrou }: { falhar: (erro: string) => void; entrou: () => void }) {
  const lugar = useRef<HTMLDivElement>(null);
  const [situacao, setSituacao] = useState<'carregando' | 'pronto' | 'reserva' | 'entrando'>('carregando');
  // As funções mudam a cada render do Portão; o botão do Google é desenhado uma vez só.
  const avisos = useRef({ falhar, entrou });
  avisos.current = { falhar, entrou };

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const [google, nonce] = await Promise.all([carregarGoogle(), criarNonce()]);
        if (!ativo || !lugar.current) return;
        google.accounts.id.initialize({
          client_id: ID_CLIENTE_GOOGLE,
          nonce: nonce.cifrado,
          ux_mode: 'popup',
          use_fedcm_for_button: true,
          callback: async ({ credential }: { credential: string }) => {
            setSituacao('entrando');
            try {
              await entrarComTokenDoGoogle(credential, nonce.original);
              avisos.current.entrou();
            } catch (falha) {
              setSituacao('pronto');
              avisos.current.falhar(falha instanceof Error ? falha.message : 'O login com o Google não foi concluído. Tente de novo.');
            }
          },
        });
        const largura = Math.min(400, Math.max(200, Math.round(lugar.current.getBoundingClientRect().width)));
        google.accounts.id.renderButton(lugar.current, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: largura, locale: 'pt-BR' });
        setSituacao('pronto');
      } catch {
        if (ativo) setSituacao('reserva');
      }
    })();
    return () => { ativo = false; };
  }, []);

  if (situacao === 'reserva') return <BotaoReserva falhar={falhar} />;
  return (
    <div className="mt-6">
      {situacao === 'entrando' && <p role="status" className="py-3 text-center text-[15px] text-suave">Entrando...</p>}
      <div ref={lugar} className={`flex min-h-11 w-full justify-center ${situacao === 'entrando' ? 'hidden' : ''}`} />
      {situacao === 'carregando' && <p role="status" className="-mt-11 py-3 text-center text-[15px] text-suave">Abrindo o Google...</p>}
    </div>
  );
}

// Login antigo (vai até o Google e volta), usado só se o botão oficial não carregar.
function BotaoReserva({ falhar }: { falhar: (erro: string) => void }) {
  const [indo, setIndo] = useState(false);
  const ir = async () => {
    setIndo(true);
    try {
      await entrarComGoogle(); // a página sai para o Google
    } catch (falha) {
      setIndo(false);
      falhar(falha instanceof Error ? falha.message : 'Não foi possível abrir o login do Google.');
    }
  };
  return <BotaoGrande onClick={() => void ir()} disabled={indo} icone={<LogoGoogle />}>{indo ? 'Abrindo o Google...' : 'Entrar com Google'}</BotaoGrande>;
}

function Entrar({ erro, falhar, entrou }: { erro?: string; falhar: (erro: string) => void; entrou: () => void }) {
  return (
    <>
      <h1 className="titulo text-[26px]">Área da loja</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-suave">Entre com a sua conta Google para editar o catálogo.</p>
      <BotaoDoGoogle falhar={falhar} entrou={entrou} />
      {erro && <p role="alert" className="mt-3 text-[15px] font-medium text-red-700">{erro}</p>}
      <p className="mt-5 text-[14px] leading-relaxed text-suave">Primeira vez? O seu pedido vai para aprovação do dono da loja.</p>
    </>
  );
}

// Pendente, recusado, loja bloqueada ou aprovado em outra loja (cada loja tem um só dono).
function Aguardando({ membro, outraLoja, bloqueada, conferir, sair }: { membro: Membro; outraLoja: boolean; bloqueada: boolean; conferir: () => void; sair: () => Promise<void> }) {
  if (bloqueada) {
    return (
      <>
        <h1 className="titulo mt-2 text-[26px]">Loja bloqueada</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-suave">O painel e o catálogo desta loja estão bloqueados. Para liberar, fale com a Nosso Projeto 3D. Assim que for liberado, é só entrar de novo.</p>
        <BotaoGrande onClick={conferir} icone={<ArrowsClockwise size={20} />}>Já foi liberado</BotaoGrande>
        <BotaoSair sair={sair} />
      </>
    );
  }
  const recusado = membro.situacao === 'recusado' || outraLoja;
  return (
    <>
      {!recusado && <HourglassMedium size={36} className="text-acento-escuro" aria-hidden />}
      <h1 className="titulo mt-2 text-[26px]">{outraLoja ? 'Esta não é a sua loja' : recusado ? 'Acesso não liberado' : `Quase lá, ${primeiroNome(membro)}!`}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-suave">
        {outraLoja ? 'Esta conta é de outra loja. Abra o painel pelo endereço da sua loja ou entre com outra conta.' : recusado ? 'O painel não foi liberado para esta conta. Se achar que é um engano, fale com o dono da loja.' : 'O seu pedido chegou ao dono da loja. Assim que for aprovado, é só entrar de novo.'}
      </p>
      <p className="mt-4 flex items-center gap-2 rounded-2xl bg-superficie-2 px-3 py-2.5 text-[14px]">
        {membro.foto && <img src={membro.foto} alt="" referrerPolicy="no-referrer" className="size-8 rounded-full object-cover" />}
        <span className="min-w-0 truncate">{membro.email}</span>
      </p>
      {!recusado && <BotaoGrande onClick={conferir} icone={<ArrowsClockwise size={20} />}>Já fui aprovado</BotaoGrande>}
      <BotaoSair sair={sair} />
    </>
  );
}
