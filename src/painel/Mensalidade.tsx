import { Warning } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { BotaoLink, IconeWhats } from '../components/Botoes';
import { linkDaMensalidade } from './ajuda';
import { avisoDaMensalidade, hojeLocal, type MinhaMensalidade } from './cobranca';
import { minhaMensalidade } from './nuvem';

// Na demonstração não há conta: a faixa aparece só com a chave abaixo no localStorage
// (ex.: {"valor":49.9,"vence":"2027-01-05"}), para conferir o visual.
const CHAVE_DEMO = 'np3d_demo_mensalidade';

function lerDemo(): MinhaMensalidade | null {
  try { return JSON.parse(localStorage.getItem(CHAVE_DEMO) ?? 'null'); } catch { return null; }
}

// Dono da loja: busca a própria mensalidade uma vez ao abrir o painel.
export function useMensalidade(ativo: boolean, demo: boolean) {
  const [m, setM] = useState<MinhaMensalidade | null>(null);
  useEffect(() => {
    if (demo) { setM(lerDemo()); return; }
    if (!ativo) return;
    let vivo = true;
    void minhaMensalidade().then((r) => { if (vivo) setM(r); });
    return () => { vivo = false; };
  }, [ativo, demo]);
  return m;
}

// Faixa no topo do painel do dono (opção A de 28/12/2026): amarela até vencer, vermelha atrasada.
// Some sozinha quando o administrador marca "Paga" (o vencimento vai para o mês seguinte).
export function FaixaMensalidade({ mensalidade, loja }: { mensalidade: MinhaMensalidade | null; loja: string }) {
  const aviso = avisoDaMensalidade(mensalidade, hojeLocal());
  if (!aviso) return null;
  return (
    <section aria-label="Mensalidade" className="mx-auto w-full max-w-5xl px-4 pt-4 md:px-6">
      <div className={`rounded-2xl bg-superficie p-4 ring-2 ${aviso.atrasada ? 'ring-red-600' : 'ring-amber-500'}`}>
        <h2 className="flex items-center gap-2 text-[16px] font-bold">
          <Warning size={20} weight="fill" className={aviso.atrasada ? 'text-red-600' : 'text-amber-500'} />
          {aviso.titulo}
        </h2>
        <p className="mt-1 text-[15px] text-suave">{aviso.detalhe}</p>
        <BotaoLink className="mt-3 w-full sm:w-auto" icone={<IconeWhats />} href={linkDaMensalidade(loja, aviso.detalhe)} target="_blank" rel="noopener noreferrer">
          Falar no WhatsApp
        </BotaoLink>
      </div>
    </section>
  );
}
