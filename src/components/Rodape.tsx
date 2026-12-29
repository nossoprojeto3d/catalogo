import { InstagramLogo } from '@phosphor-icons/react';
import { loja } from '../lib/loja';
import { marca } from '../lib/marca';
import { useUI } from '../store/ui';
import { MENSAGEM_GERAL, linkWhatsapp } from '../lib/whatsapp';
import { Camadas, IconeWhats, Logo } from './Botoes';

export function Rodape() {
  // Relê a loja quando o catálogo chega.
  useUI((s) => s.status);
  const { instagram, rodape } = loja();
  return (
    <footer className="relative mt-12 overflow-hidden bg-barra pb-[calc(58px+env(safe-area-inset-bottom))] text-sobre-barra md:mt-16 md:pb-0">
      <Camadas canto="cima" className="opacity-30" />
      <div className="relative mx-auto grid max-w-[1240px] gap-6 px-4 py-8 md:grid-cols-3 md:items-center md:px-6 md:py-12">
        <div className="flex items-center gap-3">
          <Logo className="h-12" />
          <p className="titulo text-[18px]">{marca().nome}</p>
        </div>
        <div className="text-[15px]">
          {rodape.regiao && <p>{rodape.regiao}</p>}
          {rodape.envio && <p className="mt-1">{rodape.envio}</p>}
        </div>
        <div className="flex flex-col items-start gap-1 text-[15px] font-medium">
          <a href={linkWhatsapp(MENSAGEM_GERAL)} target="_blank" rel="noopener" data-evento="duvida_whatsapp" data-link="rodape" className="inline-flex min-h-11 items-center gap-2">
            <IconeWhats /> WhatsApp
          </a>
          {instagram && (
            <a href={`https://instagram.com/${instagram}`} data-link="rodape" target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2">
              <InstagramLogo size={20} /> @{instagram}
            </a>
          )}
          <a id="area-da-loja" href={`${import.meta.env.BASE_URL}painel/`} rel="nofollow" className="inline-flex min-h-11 items-center rounded-full text-[13px] font-normal underline-offset-2 transition-[box-shadow,padding] duration-300 hover:underline data-[destaque]:bg-superficie data-[destaque]:px-3 data-[destaque]:font-semibold data-[destaque]:text-texto data-[destaque]:shadow-lg data-[destaque]:ring-4 data-[destaque]:ring-superficie/50">
            Área da loja
          </a>
        </div>
      </div>
    </footer>
  );
}
