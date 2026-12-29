import { Plus } from '@phosphor-icons/react';
import { useState } from 'react';
import { ehAntesDePedirPadrao, loja } from '../lib/loja';
import { medir } from '../lib/medicao';
import { useUI } from '../store/ui';


export function AntesDePedir() {
  const [aberto, setAberto] = useState<number | null>(null);
  useUI((s) => s.status); // relê a loja quando o catálogo chega
  const itens = loja().antesDePedir;
  if (!itens.length) return null;
  return (
    <section id="antes-de-pedir" className="mx-auto mt-12 max-w-[1240px] px-4 md:mt-16 md:px-6">
      <div>
        <h2 className="titulo text-[24px] md:text-[32px]">Antes de pedir</h2>
        {ehAntesDePedirPadrao(itens) && <p className="mt-1 text-[15px] text-suave">Garantia, cuidados e cores.</p>}
      </div>
      <ul className="mt-3 divide-y divide-linha border-y border-linha">
        {itens.map((item, i) => {
          const estaAberto = aberto === i;
          return (
            <li key={item.titulo}>
              <button
                type="button"
                aria-expanded={estaAberto}
                onClick={() => { if (!estaAberto) medir('duvida_aberta', { pergunta: item.titulo, local: 'pagina' }); setAberto(estaAberto ? null : i); }}
                className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-[16px] font-medium"
              >
                {item.titulo}
                <span className={`grid size-9 shrink-0 place-items-center rounded-full transition-transform duration-300 ${estaAberto ? 'rotate-45' : ''}`}>
                  <Plus size={16} />
                </span>
              </button>
              <div className={`grid transition-[grid-template-rows] duration-500 ease-(--ease-mola) ${estaAberto ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                  <p className="max-w-[60ch] pb-6 leading-relaxed text-suave">{item.texto}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
