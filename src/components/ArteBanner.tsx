import { BANNER, nomeDoDestino, type Banner } from '../lib/loja';

// Um banner do início: a imagem inteira enviada pelo painel (2400×1000, com o texto dentro).
// A altura segue a largura do pai (que precisa ter a classe @container): no celular a imagem
// aparece inteira (12:5); no computador a altura para em 420 px e as bordas de cima e de baixo
// são cortadas, mas nunca além da faixa central de 2400×700 (29,167% da largura).

type Props = {
  banner: Banner;
  urlImagem: string | null;
  // No painel, a prévia não é link.
  link?: boolean;
  prioridade?: boolean;
  // Imagem recém-escolhida no painel, antes do recorte final.
  posicao?: { x: number; y: number };
};

export const ALTURA_BANNER = 'h-[max(min(41.667cqw,420px),29.167cqw)]';
export const CLASSE_BANNER = `relative block w-full shrink-0 snap-center overflow-hidden bg-superficie-2 ${ALTURA_BANNER}`;

export function ArteBanner({ banner, urlImagem, link = true, prioridade, posicao }: Props) {
  const nome = nomeDoDestino(banner.destino);
  const conteudo = urlImagem
    ? <img src={urlImagem} alt="" width={BANNER.largura} height={BANNER.altura} loading={prioridade ? 'eager' : 'lazy'} fetchPriority={prioridade ? 'high' : undefined} className="size-full object-cover" style={posicao ? { objectPosition: `${posicao.x}% ${posicao.y}%` } : undefined} />
    : <span className="grid size-full place-items-center text-[14px] font-medium text-suave">Sem imagem</span>;
  return link
    ? <a href={banner.destino} aria-label={nome ? `Ver ${nome}` : 'Ver peças'} className={CLASSE_BANNER}>{conteudo}</a>
    : <div className={CLASSE_BANNER}>{conteudo}</div>;
}
