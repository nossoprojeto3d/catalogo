import type { ComponentProps, ReactNode } from 'react';
import { WhatsappLogo } from '@phosphor-icons/react';
import { desenhoDaLogo, type DesenhoLogo } from '../lib/marca';
import { useUI } from '../store/ui';

type Tom = 'acento' | 'contorno';

const TONS: Record<Tom, string> = {
  acento: 'bg-acento text-sobre-acento hover:bg-acento-forte',
  contorno: 'bg-superficie text-texto ring-1 ring-texto/20 hover:ring-texto/50',
};

const base =
  'inline-flex min-h-[52px] select-none items-center justify-center gap-2 rounded-full px-5 text-center text-[16px] font-semibold transition-[background-color,box-shadow,scale] duration-200 active:scale-[0.98]' +
  // Desativado em cinza (opção B de 08/12/2026): o limão fica só no que dá para tocar.
  ' disabled:cursor-not-allowed disabled:bg-superficie-2 disabled:text-texto/40 disabled:ring-0 disabled:hover:bg-superficie-2 disabled:active:scale-100';

export function BotaoLink({ tom = 'acento', icone, children, className = '', ...props }: ComponentProps<'a'> & { tom?: Tom; icone?: ReactNode }) {
  return (
    <a className={`${base} ${TONS[tom]} ${className}`} {...props}>
      {icone}
      <span>{children}</span>
    </a>
  );
}

export function Botao({ tom = 'acento', icone, children, className = '', ...props }: ComponentProps<'button'> & { tom?: Tom; icone?: ReactNode }) {
  return (
    <button type="button" className={`${base} ${TONS[tom]} ${className}`} {...props}>
      {icone}
      <span>{children}</span>
    </button>
  );
}

// Assinatura da marca: linhas de camadas de impressão em um canto. O elemento
// pai precisa ser relative e ter overflow-hidden.
export const Camadas = ({ canto = 'baixo', className = '' }: { canto?: 'baixo' | 'cima'; className?: string }) => (
  <span aria-hidden className={`camadas camadas-${canto} ${className}`} />
);

export const IconeWhats = ({ size = 20 }: { size?: number }) => <WhatsappLogo size={size} weight="regular" />;

// Botão redondo só com ícone (fechar, compartilhar)
export function BotaoIcone({ className = '', children, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={`relative grid size-11 place-items-center rounded-full transition-[background-color,scale] duration-200 hover:bg-texto/8 active:scale-95 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

// Logo da marca. No modo "cor do texto" a imagem vira máscara e assume a cor ao redor
// (funciona em qualquer cor de barra); no modo "original" aparece como foi enviada.
export function Logo({ className = '', desenho }: { className?: string; desenho?: DesenhoLogo }) {
  useUI((s) => s.status); // redesenha quando o catálogo (e a marca) chega
  const d = desenho ?? desenhoDaLogo();
  if (d.original) return <img src={d.url} alt="" aria-hidden className={`inline-block w-auto object-contain ${className}`} style={{ aspectRatio: d.proporcao }} />;
  const url = `url("${d.url}")`;
  return (
    <span
      aria-hidden
      className={`inline-block bg-current ${className}`}
      style={{ aspectRatio: d.proporcao, maskImage: url, WebkitMaskImage: url, maskSize: 'contain', WebkitMaskSize: 'contain', maskRepeat: 'no-repeat', WebkitMaskRepeat: 'no-repeat', maskPosition: 'center', WebkitMaskPosition: 'center' }}
    />
  );
}
