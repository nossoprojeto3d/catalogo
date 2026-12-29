import type { CSSProperties, ReactNode } from 'react';
import { nomeDoDestino, type Banner } from '../lib/loja';
import { luz } from '../lib/marca';

// Duas cores quase iguais (distância entre os canais RGB): botão na cor do fundo some.
const canais = (cor: string) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
const parecidas = (a: string, b: string) => Math.hypot(...canais(a).map((c, i) => c - canais(b)[i])) < 80;
import { Camadas } from './Botoes';

// Um banner do início, montado por código a partir das configurações do painel. É o mesmo desenho
// dos banners que estavam fixos no código (Natal = arco, Fé = cartão, Criançada = dupla).
// As medidas seguem a largura do pai, que precisa ter a classe @container (@3xl = 768 px, @5xl = 1024 px):
// assim a prévia do painel fica igual ao site.

type Props = {
  banner: Banner;
  // Endereço da foto de uma peça pelo código.
  foto: (codigo: string) => string | null;
  // No painel, a prévia não é link.
  link?: boolean;
  prioridade?: boolean;
};

export const ALTURA_BANNER = 'h-[232px] @3xl:h-[420px]';
const IMAGEM = 'h-full w-full object-cover';
const SOMBRA = 'shadow-(--shadow-flutua)';

// Cores dos textos e do botão a partir do fundo (as mesmas dos banners de antes):
// fundo escuro: título na cor de destaque e texto claro; fundo parecido com o destaque: botão escuro;
// fundo claro: texto grafite e botão na cor de destaque.
type Tons = { texto: string; titulo: string; botao: string; textoBotao: string };
export function tonsDoBanner(fundo: string): Tons {
  if (luz(fundo) < 0.2) return { texto: '#f6fbe6', titulo: 'var(--color-acento)', botao: 'var(--color-acento)', textoBotao: 'var(--color-sobre-acento)' };
  const destaque = typeof document === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue('--color-acento').trim();
  const corDestaque = /^#[0-9a-f]{6}$/i.test(destaque) ? destaque : '#c6f432';
  if (parecidas(fundo, corDestaque)) return { texto: 'var(--color-sobre-acento)', titulo: 'var(--color-sobre-acento)', botao: 'var(--color-sobre-acento)', textoBotao: '#f8f9f4' };
  return { texto: 'var(--color-texto)', titulo: 'var(--color-texto)', botao: 'var(--color-acento)', textoBotao: 'var(--color-sobre-acento)' };
}

// Estrela de quatro pontas, desenhada aqui para não depender de imagem.
function Estrela({ className, cor }: { className: string; cor: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`absolute ${className}`} fill={cor}>
      <path d="M12 0c1 7 4 10 12 12-8 2-11 5-12 12-1-7-4-10-12-12 8-2 11-5 12-12Z" />
    </svg>
  );
}

// Varal de bolinhas de Natal no topo do banner.
function Varal() {
  const bolas = [
    [40, 34, '#e5322d'], [150, 56, '#c6f432'], [270, 44, '#ffffff'], [400, 62, '#e5322d'],
    [530, 44, '#c6f432'], [660, 58, '#ffffff'], [790, 40, '#e5322d'], [920, 56, '#c6f432'],
    [1050, 42, '#ffffff'], [1160, 54, '#e5322d'],
  ] as const;
  return (
    <svg viewBox="0 0 1200 90" preserveAspectRatio="xMidYMin slice" aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[44px] w-full @3xl:h-[90px]">
      <path d="M0 8C200 60 400 60 600 24S1000-4 1200 40" fill="none" stroke="#9cc7a8" strokeWidth="2" />
      {bolas.map(([x, y, cor]) => (
        <g key={x}>
          <rect x={x - 3} y={y - 11} width="6" height="5" rx="1" fill="#d7e5da" />
          <circle cx={x} cy={y} r="8" fill={cor} />
        </g>
      ))}
    </svg>
  );
}

function Texto({ b, tons }: { b: Banner; tons: Tons }) {
  return (
    <div className={`relative z-10 w-[56%] shrink-0 px-4 pb-6 ${b.varal ? 'pt-5' : ''} @3xl:w-1/2 @3xl:px-6 @3xl:pb-0 @3xl:pt-0 @5xl:pl-20`} style={{ color: tons.texto }}>
      <h2 className="titulo text-[22px] @3xl:max-w-[14ch] @3xl:text-[38px] @5xl:text-[56px]" style={{ color: tons.titulo }}>{b.titulo}</h2>
      {b.texto && <p className="hidden max-w-[34ch] leading-snug @3xl:mt-3 @3xl:block @3xl:text-[18px]">{b.texto}</p>}
      {b.botao && <span className="mt-2.5 inline-flex min-h-10 items-center whitespace-nowrap rounded-full px-4 text-[14px] font-semibold @3xl:mt-6 @3xl:min-h-[52px] @3xl:px-7 @3xl:text-[16px]" style={{ background: tons.botao, color: tons.textoBotao }}>{b.botao}</span>}
    </div>
  );
}

export function ArteBanner({ banner: b, foto, link = true, prioridade }: Props) {
  const tons = tonsDoBanner(b.fundo);
  const escuro = luz(b.fundo) < 0.2;
  const img = (i: number, className = IMAGEM) => {
    const url = b.fotos[i] ? foto(b.fotos[i]) : null;
    return url
      ? <img src={url} alt="" loading={prioridade && i === 0 ? 'eager' : 'lazy'} className={className} />
      : <span className={`block bg-black/10 ${className}`} />;
  };

  // Antes do texto: enfeites e o círculo do cartão. Depois: a(s) foto(s).
  let camadas: ReactNode;
  let fundoDecorado: ReactNode = null;
  let fotos: ReactNode;
  if (b.modelo === 'arco') {
    camadas = <Camadas canto="baixo" className="hidden text-acento opacity-40 @3xl:block" />;
    fotos = (
      <div className="relative ml-auto mr-4 h-[176px] w-[36%] self-end @3xl:mx-auto @3xl:mt-[60px] @3xl:h-[340px] @3xl:w-[400px]">
        <div className="h-full overflow-hidden rounded-t-[999px] ring-4 ring-acento">{img(0)}</div>
      </div>
    );
  } else if (b.modelo === 'cartao') {
    camadas = <Camadas canto="cima" className="camadas-curta opacity-20" />;
    fundoDecorado = <div aria-hidden className="absolute -bottom-20 -right-14 size-[220px] rounded-full bg-acento @3xl:bottom-auto @3xl:right-[-40px] @3xl:size-[560px]" />;
    fotos = (
      <div className="relative mb-3 ml-auto mr-4 h-[150px] w-[36%] @3xl:mx-auto @3xl:mb-0 @3xl:h-[320px] @3xl:w-[420px]">
        {img(0, `${IMAGEM} rotate-[-3deg] rounded-3xl ${SOMBRA}`)}
      </div>
    );
  } else {
    camadas = <Camadas canto="cima" className="camadas-curta opacity-30" />;
    fotos = (
      <div className="relative mb-3 ml-auto mr-4 flex h-[150px] w-[36%] items-center justify-center gap-3 @3xl:mx-auto @3xl:mb-0 @3xl:h-[320px] @3xl:w-1/2 @3xl:px-6">
        <div className={`absolute left-0 top-0 h-[106px] w-[72%] rotate-[-3deg] overflow-hidden rounded-2xl ${SOMBRA} @3xl:static @3xl:h-full @3xl:w-[46%] @3xl:rounded-3xl`}>{img(0)}</div>
        <div className={`absolute bottom-0 right-0 h-[106px] w-[72%] rotate-[3deg] overflow-hidden rounded-2xl ${SOMBRA} @3xl:static @3xl:h-full @3xl:w-[46%] @3xl:rounded-3xl`}>{img(1)}</div>
      </div>
    );
  }

  const conteudo = (
    <>
      {camadas}
      <div className="relative mx-auto flex h-full max-w-[1240px] items-center">
        {b.varal && <Varal />}
        {b.estrelas && (
          <>
            <Estrela className="right-[43%] top-[52px] size-4 @3xl:right-[46%] @3xl:top-[120px] @3xl:size-7" cor="var(--color-acento)" />
            <Estrela className="hidden @3xl:left-[44%] @3xl:block @3xl:bottom-[70px] @3xl:size-6" cor={escuro ? '#ffffff' : 'var(--color-texto)'} />
          </>
        )}
        {fundoDecorado}
        <Texto b={b} tons={tons} />
        {fotos}
      </div>
    </>
  );
  const classe = `relative block w-full shrink-0 snap-center overflow-hidden ${ALTURA_BANNER}`;
  const estilo: CSSProperties = { background: b.fundo, color: tons.texto };
  const nome = nomeDoDestino(b.destino);
  return link
    ? <a href={b.destino} data-evento="clique_banner" data-opcao={b.titulo} data-destino={nome || 'Todas'} data-link="banner" aria-label={`${b.titulo}: ver ${nome || 'as peças'}`} className={classe} style={estilo}>{conteudo}</a>
    : <div className={classe} style={estilo}>{conteudo}</div>;
}
