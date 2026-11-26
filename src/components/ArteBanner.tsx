import { BANNER, imagemDoBanner, nomeDoDestino, type Banner, type TelaBanner } from '../lib/loja';

// Um banner do início: a imagem do computador ou a do celular, enviadas pelo painel.
// A altura segue a largura do pai (que precisa ter a classe @container): no celular a imagem
// aparece inteira (375×232); a partir de 768 px vale a do computador, com 420 px de altura
// (mais baixa abaixo de 1240 px, para a faixa central caber) e as laterais cortadas se sobrar.

type Props = {
  banner: Banner;
  url: (caminho: string) => string | null;
  // No painel, a prévia não é link.
  link?: boolean;
  prioridade?: boolean;
  // Prévia do painel: mostra sempre esta imagem (no site, a tela decide).
  tela?: TelaBanner;
  // Imagens recém-escolhidas no painel, antes de salvar.
  novas?: Partial<Record<TelaBanner, string>>;
};

export const ALTURA_BANNER = 'h-[61.867cqw] @3xl:h-[min(420px,33.871cqw)]';
export const CLASSE_BANNER = `relative block w-full shrink-0 snap-center overflow-hidden bg-superficie-2 ${ALTURA_BANNER}`;

const IMG = 'block size-full object-cover';

export function ArteBanner({ banner, url, link = true, prioridade, tela, novas }: Props) {
  const nome = nomeDoDestino(banner.destino);
  const endereco = (t: TelaBanner) => novas?.[t] ?? (imagemDoBanner(banner, t) ? url(imagemDoBanner(banner, t)) : null);
  const pc = endereco('computador');
  const celular = endereco('celular');
  const comum = { alt: '', loading: prioridade ? 'eager' : 'lazy', fetchPriority: prioridade ? 'high' : undefined, className: IMG } as const;
  let conteudo;
  if (tela) {
    const unica = tela === 'celular' ? celular : pc;
    const medida = BANNER[tela];
    conteudo = unica ? <img src={unica} width={medida.largura} height={medida.altura} {...comum} /> : <SemImagem />;
  } else if (pc || celular) {
    conteudo = (
      <picture>
        {pc && <source media={`(min-width: ${BANNER.quebra}px)`} srcSet={pc} width={BANNER.computador.largura} height={BANNER.computador.altura} />}
        <img src={celular ?? pc!} width={BANNER.celular.largura} height={BANNER.celular.altura} {...comum} />
      </picture>
    );
  } else conteudo = <SemImagem />;
  return link
    ? <a href={banner.destino} aria-label={nome ? `Ver ${nome}` : 'Ver peças'} className={CLASSE_BANNER}>{conteudo}</a>
    : <div className={CLASSE_BANNER}>{conteudo}</div>;
}

const SemImagem = () => <span className="grid size-full place-items-center text-[14px] font-medium text-suave">Sem imagem</span>;
