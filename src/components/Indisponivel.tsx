import { marca } from '../lib/marca';
import { Camadas, Logo } from './Botoes';

// Catálogo de loja bloqueada pelo administrador (opção A de 29/11/2026): tela cheia com a marca
// da loja e um aviso discreto. Não diz o motivo para os clientes dela e não mostra produto
// (o catalogo.json publicado já sai vazio). No computador, tudo em escala maior (opção A de 30/11/2026).
// Cores, logo e nome são os da Identidade da loja.
export function Indisponivel() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-barra px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-center text-sobre-barra">
      <Camadas canto="baixo" className="opacity-40" />
      <Logo className="h-20 md:h-40" />
      <p className="titulo mt-5 text-[24px] leading-tight md:mt-8 md:text-[40px]">{marca().nome}</p>
      <h1 className="mt-8 text-[20px] font-semibold md:mt-14 md:text-[32px]">Catálogo indisponível no momento</h1>
      <p className="mt-2 max-w-xs text-[16px] leading-relaxed opacity-80 md:mt-3 md:max-w-md md:text-[20px]">Volte em breve.</p>
    </main>
  );
}
