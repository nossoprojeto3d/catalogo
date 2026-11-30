import { Botao } from '../components/Botoes';

// Salvar e, quando há alteração, Descartar (opção A de 30/11/2026). Descartar volta ao último salvo
// na hora, sem perguntar e sem mexer no site.
export function BotoesSalvar({ ocupado, alterado, salvar, descartar }: { ocupado: boolean; alterado: boolean; salvar: () => void; descartar: () => void }) {
  return (
    <div className="flex gap-2 md:justify-end">
      {alterado && !ocupado && (
        <Botao type="button" tom="contorno" className="shrink-0" onClick={descartar}>Descartar</Botao>
      )}
      <Botao type="button" className="min-w-0 flex-1 disabled:opacity-50 md:w-72 md:flex-none" onClick={salvar} disabled={ocupado || !alterado}>
        {ocupado ? 'Salvando...' : alterado ? 'Salvar no site' : 'Nenhuma alteração'}
      </Botao>
    </div>
  );
}
