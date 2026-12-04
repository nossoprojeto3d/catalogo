import { useMemo } from 'react';
import type { ArquivoCatalogo } from '../lib/catalogo';
import { coresSugeridas } from './banners';

// Bolinhas de cor para escolher com um toque, embaixo de um seletor de cor (opção A de
// 04/12/2026). As cores vêm do catálogo salvo (coresSugeridas): Identidade e fundos de banners.
type Grupo = { rotulo: string; cores: { cor: string; nome?: string }[] };

function CoresRapidas({ grupos, atual, escolher }: { grupos: Grupo[]; atual: string; escolher: (cor: string) => void }) {
  return (
    <div className="mt-3 space-y-1.5 text-[13px] text-suave">
      {grupos.filter((g) => g.cores.length).map((g) => (
        <div key={g.rotulo} className="flex flex-wrap items-center gap-x-1">
          <span className="w-[92px] shrink-0">{g.rotulo}</span>
          {g.cores.map(({ cor, nome }) => (
            <button key={cor} type="button" onClick={() => escolher(cor)} aria-label={`Usar ${nome ? `a cor ${nome.toLowerCase()}` : 'esta cor'} (${cor.toUpperCase()})`} title={cor.toUpperCase()}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full text-[14px] font-medium ${nome ? 'pl-1 pr-2' : 'px-1'}`}>
              <span className={`size-8 rounded-full ring-1 ring-black/15 ${atual.toLowerCase() === cor ? 'outline-2 outline-offset-2 outline-acento-escuro' : ''}`} style={{ background: cor }} />
              {nome}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

// Banner: "Da sua marca" (barra e destaque) e "Já usadas" (fundos de outros banners).
export function CoresDoBanner({ arquivo, atual, escolher }: { arquivo: ArquivoCatalogo; atual: string; escolher: (cor: string) => void }) {
  const { marca, usadas } = useMemo(() => coresSugeridas(arquivo), [arquivo]);
  return <CoresRapidas atual={atual} escolher={escolher} grupos={[{ rotulo: 'Da sua marca:', cores: marca }, { rotulo: 'Já usadas:', cores: usadas.map((cor) => ({ cor })) }]} />;
}

// Identidade: as cores salvas da marca e as dos banners, numa linha só (até 6).
export function CoresDaIdentidade({ arquivo, atual, escolher }: { arquivo: ArquivoCatalogo; atual: string; escolher: (cor: string) => void }) {
  const cores = useMemo(() => {
    const { marca, usadas } = coresSugeridas(arquivo);
    return [...marca.map((c) => c.cor), ...usadas].slice(0, 6).map((cor) => ({ cor }));
  }, [arquivo]);
  return <CoresRapidas atual={atual} escolher={escolher} grupos={[{ rotulo: 'Já usadas:', cores }]} />;
}
