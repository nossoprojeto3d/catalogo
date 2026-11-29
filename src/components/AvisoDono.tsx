import { PencilSimple, X } from '@phosphor-icons/react';
import { useState } from 'react';

// Aviso para o dono da loja (opção B de 29/11/2026): aparece uma vez, só no aparelho em que
// alguém já entrou no painel (sessão salva pelo login do Google). O cliente que compra nunca vê.
const SESSAO_DO_PAINEL = 'np3d_catalogo_sessao';
const JA_VIU = 'np3d_aviso_area_loja';

const deveMostrar = () => {
  try {
    return !!localStorage.getItem(SESSAO_DO_PAINEL) && !localStorage.getItem(JA_VIU);
  } catch {
    return false;
  }
};

export function AvisoDono() {
  const [mostrar, setMostrar] = useState(deveMostrar);
  if (!mostrar) return null;

  const fechar = () => {
    try { localStorage.setItem(JA_VIU, '1'); } catch { /* navegação privada: some só nesta visita */ }
    setMostrar(false);
  };

  // Rola até o link do rodapé e o destaca por alguns segundos.
  const irPara = () => {
    fechar();
    const link = document.getElementById('area-da-loja');
    if (!link) return;
    const suave = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    link.scrollIntoView({ block: 'center', behavior: suave ? 'smooth' : 'auto' });
    link.focus({ preventScroll: true });
    link.dataset.destaque = '1';
    setTimeout(() => { delete link.dataset.destaque; }, 4000);
  };

  return (
    <div role="status" className="bg-superficie-2 px-4 pt-[env(safe-area-inset-top)] text-texto ring-1 ring-linha">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-3 gap-y-2 py-3 md:flex-nowrap md:px-2">
        <PencilSimple size={20} className="shrink-0 text-acento-escuro" aria-hidden />
        <p className="min-w-0 flex-1 text-[15px] leading-snug">
          <span className="font-semibold">Você é o dono.</span> A área da loja, para editar o catálogo, fica no rodapé.
        </p>
        <span className="flex w-full gap-2 pl-8 md:w-auto md:pl-0">
          <button type="button" onClick={irPara} className="inline-flex min-h-11 items-center rounded-full bg-acento px-4 text-[15px] font-semibold text-sobre-acento active:scale-[0.97]">
            Ir para lá
          </button>
          <button type="button" onClick={fechar} className="inline-flex min-h-11 items-center gap-1 rounded-full px-3 text-[15px] font-medium text-suave">
            <X size={16} aria-hidden /> Fechar
          </button>
        </span>
      </div>
    </div>
  );
}
