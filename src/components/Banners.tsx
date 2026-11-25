import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSemMovimento } from '../hooks/useTela';
import { bannersVisiveis } from '../lib/loja';
import { useAlgumPainelAberto, useUI } from '../store/ui';
import { ALTURA_BANNER, ArteBanner } from './ArteBanner';

const INTERVALO_MS = 6000;
import { imagemDemo } from '../demo';

const urlImagem = (caminho: string) => (import.meta.env.VITE_DEMO && imagemDemo(caminho)) || `${import.meta.env.BASE_URL}${caminho}`;

// Carrossel simples: arrasta com o dedo (scroll-snap) e troca sozinho, parando
// quando a pessoa interage, abre um painel ou pede menos movimento.
// Os banners vêm do catálogo (editados no painel, aba Banners).
export function Banners() {
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const semMovimento = useSemMovimento();
  const painelAberto = useAlgumPainelAberto();
  const status = useUI((s) => s.status);
  const categorias = useUI((s) => s.categorias);
  const todos = useUI((s) => s.banners);
  const banners = useMemo(() => bannersVisiveis(todos, categorias), [todos, categorias]);
  const total = banners.length;

  const ir = useCallback((i: number) => {
    const el = trilho.current;
    if (el) el.scrollTo({ left: el.clientWidth * i, behavior: semMovimento ? 'auto' : 'smooth' });
  }, [semMovimento]);

  useEffect(() => {
    if (pausado || semMovimento || painelAberto || total < 2) return;
    const t = setInterval(() => {
      const el = trilho.current;
      if (el) ir((Math.round(el.scrollLeft / el.clientWidth) + 1) % total);
    }, INTERVALO_MS);
    return () => clearInterval(t);
  }, [pausado, semMovimento, painelAberto, ir, total]);

  // Enquanto o catálogo chega, guarda o lugar do banner para a página não pular.
  if (status === 'carregando') return <div className="@container"><div aria-hidden className={`esqueleto w-full ${ALTURA_BANNER}`} /></div>;
  if (total === 0) return null;

  const seta = 'absolute top-1/2 z-20 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-superficie/90 text-texto shadow-(--shadow-suave) lg:grid';
  return (
    <section
      aria-label="Destaques"
      aria-roledescription="carrossel"
      className="@container relative"
      onPointerDown={() => setPausado(true)}
      onFocusCapture={() => setPausado(true)}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
    >
      <div ref={trilho} onScroll={(e) => setAtual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="sem-barra flex snap-x snap-mandatory overflow-x-auto">
        {banners.map((b, i) => <ArteBanner key={b.id} banner={b} urlImagem={urlImagem(b.imagem)} prioridade={i === 0} />)}
      </div>
      {total > 1 && (
        <>
          <button type="button" onClick={() => ir((atual + total - 1) % total)} aria-label="Banner anterior" className={`${seta} left-4`}><CaretLeft size={20} /></button>
          <button type="button" onClick={() => ir((atual + 1) % total)} aria-label="Próximo banner" className={`${seta} right-4`}><CaretRight size={20} /></button>
          <div className="z-20 mt-2 flex justify-center md:absolute md:inset-x-0 md:bottom-2.5 md:mt-0">
            <div className="flex rounded-full bg-superficie-2 px-1 md:bg-superficie/90">
              {banners.map((b, i) => (
                <button key={b.id} type="button" onClick={() => ir(i)} aria-label={`Ver banner ${i + 1} de ${total}`} aria-current={i === atual} className="grid size-7 place-items-center">
                  <span className={`size-2 rounded-full transition-colors ${i === atual ? 'bg-texto' : 'bg-texto/25'}`} />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
