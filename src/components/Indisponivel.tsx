import { marca } from '../lib/marca';
import { Camadas, Logo } from './Botoes';

// Catálogo de loja bloqueada pelo administrador (opção A de 29/11/2026): tela cheia com a marca
// da loja e um aviso discreto. Não diz o motivo para os clientes dela e não mostra produto
// (o catalogo.json publicado já sai vazio).
export function Indisponivel() {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-barra px-6 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-center text-sobre-barra">
      <Camadas canto="baixo" className="opacity-40" />
      <Logo className="h-20" />
      <p className="titulo mt-5 text-[24px] leading-tight">{marca().nome}</p>
      <h1 className="mt-8 text-[20px] font-semibold">Catálogo indisponível no momento</h1>
      <p className="mt-2 max-w-xs text-[16px] leading-relaxed opacity-80">Volte em breve.</p>
    </main>
  );
}
