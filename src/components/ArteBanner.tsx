import type { CSSProperties } from 'react';
import { tonsDoFundo, type Banner } from '../lib/loja';
import { Camadas } from './Botoes';

// Um banner do início, montado com o que foi preenchido no painel: texto à esquerda,
// arte da IA à direita. Usa container query (@3xl = 768px, @5xl = 1024px) em vez da
// largura da tela, para a prévia do painel mostrar o celular e o computador de verdade.
// O elemento pai precisa ter a classe @container.

type Props = {
  banner: Banner;
  urlImagem: string | null;
  // No painel, a prévia não é link.
  link?: boolean;
  prioridade?: boolean;
  // Foto recém-escolhida no painel, antes do recorte final.
  posicao?: { x: number; y: number };
};

const IMAGEM = 'h-full w-full object-cover';

function Imagem({ banner, urlImagem, prioridade, posicao, anel }: Props & { anel: string }) {
  const estilo: CSSProperties | undefined = posicao ? { objectPosition: `${posicao.x}% ${posicao.y}%` } : undefined;
  const img = urlImagem
    ? <img src={urlImagem} alt="" loading={prioridade ? 'eager' : 'lazy'} fetchPriority={prioridade ? 'high' : undefined} className={IMAGEM} style={estilo} />
    : <div className="grid size-full place-items-center bg-black/10 text-[13px] font-medium opacity-70">Sem imagem</div>;

  if (banner.forma === 'arco') {
    return (
      <div className="relative ml-auto mr-4 h-[176px] w-[36%] shrink-0 self-end @3xl:mx-auto @3xl:mt-[60px] @3xl:h-[340px] @3xl:w-[400px]">
        <div className="h-full overflow-hidden rounded-t-[999px] ring-4" style={{ ['--tw-ring-color' as string]: anel }}>{img}</div>
      </div>
    );
  }
  if (banner.forma === 'cartao') {
    return (
      <div className="relative mb-3 ml-auto mr-4 h-[150px] w-[36%] shrink-0 @3xl:mx-auto @3xl:mb-0 @3xl:h-[320px] @3xl:w-[420px]">
        <div className="h-full rotate-[-3deg] overflow-hidden rounded-3xl shadow-(--shadow-flutua)">{img}</div>
      </div>
    );
  }
  // Inteira: a arte ocupa a metade direita e se funde com o fundo pela esquerda.
  return (
    <div aria-hidden className="absolute inset-y-0 right-0 w-[48%] @3xl:w-[55%]">
      {img}
      <div className="absolute inset-y-0 left-0 w-1/3" style={{ background: `linear-gradient(to right, ${banner.fundo}, transparent)` }} />
    </div>
  );
}

export function ArteBanner(props: Props) {
  const { banner, link = true } = props;
  const tons = tonsDoFundo(banner.fundo);
  const classe = 'relative block h-[232px] w-full shrink-0 snap-center overflow-hidden @3xl:h-[420px]';
  const conteudo = (
    <>
      <Camadas canto={tons.escuro ? 'baixo' : 'cima'} className={tons.escuro ? 'hidden text-acento opacity-40 @3xl:block' : 'camadas-curta text-texto opacity-20'} />
      {banner.forma === 'inteira' && <Imagem {...props} anel="" />}
      <div className="relative mx-auto flex h-full max-w-[1240px] items-center">
        <div className="relative z-10 w-[56%] shrink-0 px-4 pb-6 @3xl:w-1/2 @3xl:px-6 @3xl:pb-0 @5xl:pl-20" style={{ color: tons.texto }}>
          <h2 className="titulo break-words text-[22px] @3xl:max-w-[14ch] @3xl:text-[38px] @5xl:text-[56px]" style={{ color: tons.titulo }}>{banner.titulo || 'Título do banner'}</h2>
          {banner.texto && <p className="hidden max-w-[34ch] leading-snug @3xl:mt-3 @3xl:block @3xl:text-[18px]">{banner.texto}</p>}
          <span className="mt-2.5 inline-flex min-h-10 max-w-full items-center truncate whitespace-nowrap rounded-full px-4 text-[14px] font-semibold @3xl:mt-6 @3xl:min-h-[52px] @3xl:px-7 @3xl:text-[16px]" style={{ background: tons.botao, color: tons.textoBotao }}>
            {banner.botao || 'Botão'}
          </span>
        </div>
        {banner.forma !== 'inteira' && <Imagem {...props} anel={tons.escuro ? '#c6f432' : '#ffffff'} />}
      </div>
    </>
  );
  const estilo = { background: banner.fundo };
  return link
    ? <a href={banner.destino} aria-label={`${banner.titulo}: ${banner.botao}`} className={classe} style={estilo}>{conteudo}</a>
    : <div className={classe} style={estilo}>{conteudo}</div>;
}
