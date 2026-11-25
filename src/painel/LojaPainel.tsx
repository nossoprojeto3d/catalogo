import { Plus, X } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import type { ArquivoCatalogo } from '../lib/catalogo';
import { completarLoja, CORES_DE_FUNDO, novoId, type Aviso, type Loja } from '../lib/loja';
import { CAMPO, ROTULO } from './Acesso';
import { avisoVazio, errosDaLoja, lojaSemErros } from './banners';
import { BarraSalvar } from './BannersPainel';
import { Aviso as AvisoErro, Bloco, campo, Interruptor } from './Ficha';
import { ErroPainel } from './github';

const MAX_COMBOS = 3;

type Props = {
  arquivo: ArquivoCatalogo;
  salvar: (original: Loja, loja: Loja) => Promise<void>;
  recarregar: () => void;
  avisarAlterado: (alterado: boolean) => void;
};

// Número digitado no campo: vazio vira 0, para o erro aparecer no lugar certo.
const numero = (texto: string) => Number(texto.replace(/\D/g, '')) || 0;

export function LojaPainel({ arquivo, salvar, recarregar, avisarAlterado }: Props) {
  const inicial = useMemo(() => completarLoja(arquivo.loja), [arquivo]);
  const [l, setL] = useState<Loja>(inicial);
  const [tentou, setTentou] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [conflito, setConflito] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const alterado = JSON.stringify(l) !== JSON.stringify(inicial);
  useEffect(() => avisarAlterado(alterado), [alterado, avisarAlterado]);
  const ec = tentou ? errosDaLoja(l) : { avisos: {} as Record<number, string> };

  const mudarPorta = (qual: 'voce' | 'brindes', chave: 'titulo' | 'texto' | 'acao', valor: string) =>
    setL({ ...l, portas: { ...l.portas, [qual]: { ...l.portas[qual], [chave]: valor } } });
  const mudarCombo = (i: number, chave: 'quantidade' | 'desconto', valor: string) =>
    setL({ ...l, combos: l.combos.map((c, j) => (j === i ? { ...c, [chave]: numero(valor) } : c)) });
  const mudarAviso = <K extends keyof Aviso>(i: number, chave: K, valor: Aviso[K]) =>
    setL({ ...l, avisos: l.avisos.map((a, j) => (j === i ? { ...a, [chave]: valor } : a)) });
  const alternarBrindes = (nome: string) =>
    setL({ ...l, categoriasBrindes: l.categoriasBrindes.includes(nome) ? l.categoriasBrindes.filter((c) => c !== nome) : [...l.categoriasBrindes, nome] });

  const enviar = async () => {
    setTentou(true);
    setErros([]);
    setConflito(false);
    const problemas = errosDaLoja(l);
    if (!lojaSemErros(problemas)) {
      const alvo = problemas.whatsapp ? 'loja-whatsapp' : problemas.instagram ? 'loja-instagram' : problemas.combos ? 'loja-combos' : `loja-aviso-${Object.keys(problemas.avisos)[0]}`;
      document.getElementById(alvo)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    setOcupado(true);
    try {
      await salvar(inicial, completarLoja({ ...l, portas: limparPortas(l), rodape: { regiao: l.rodape.regiao.trim(), envio: l.rodape.envio.trim() } }));
      setTentou(false);
    } catch (falha) {
      if (falha instanceof ErroPainel && falha.tipo === 'conflito') setConflito(true);
      setErros([falha instanceof Error ? falha.message : 'Não foi possível salvar. Tente de novo.']);
    } finally {
      setOcupado(false);
    }
  };

  const categorias = arquivo.categorias.map((c) => c.nome);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:px-6">
      <h1 className="titulo text-[24px] md:text-[30px]">Loja</h1>

      <div className="mt-4 grid gap-3 md:grid-cols-2 md:items-start md:gap-4">
        <div className="min-w-0 space-y-3 md:space-y-4">
          <Bloco titulo="Contato">
            <div className="space-y-4">
              <div>
                <label className={ROTULO}>WhatsApp dos pedidos
                  <input id="loja-whatsapp" inputMode="numeric" className={`${campo(ec.whatsapp)} mt-1.5 font-normal`} value={l.whatsapp} onChange={(e) => setL({ ...l, whatsapp: e.target.value.replace(/[^\d]/g, '') })} aria-invalid={!!ec.whatsapp} />
                </label>
                <AvisoErro texto={ec.whatsapp} />
              </div>
              <div>
                <label className={ROTULO}>Instagram
                  <span className="relative mt-1.5 block">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 font-normal text-suave">@</span>
                    <input id="loja-instagram" className={`${campo(ec.instagram)} pl-9 font-normal`} value={l.instagram} onChange={(e) => setL({ ...l, instagram: e.target.value.replace(/^@/, '').trim() })} aria-invalid={!!ec.instagram} autoCapitalize="none" />
                  </span>
                </label>
                <AvisoErro texto={ec.instagram} />
              </div>
            </div>
          </Bloco>

          {(['voce', 'brindes'] as const).map((qual) => (
            <Bloco key={qual} titulo={qual === 'voce' ? 'Cartão "Para você", no início' : 'Cartão "Brindes", no início'}>
              <div className="space-y-4">
                <label className={ROTULO}>Título
                  <input className={`${CAMPO} mt-1.5 font-normal`} value={l.portas[qual].titulo} onChange={(e) => mudarPorta(qual, 'titulo', e.target.value)} />
                </label>
                <label className={ROTULO}>Frase
                  <input className={`${CAMPO} mt-1.5 font-normal`} value={l.portas[qual].texto} onChange={(e) => mudarPorta(qual, 'texto', e.target.value)} />
                </label>
                <label className={ROTULO}>Botão
                  <input className={`${CAMPO} mt-1.5 font-normal`} value={l.portas[qual].acao} onChange={(e) => mudarPorta(qual, 'acao', e.target.value)} />
                </label>
              </div>
            </Bloco>
          ))}

          <Bloco titulo="Rodapé">
            <div className="space-y-4">
              <label className={ROTULO}>Primeira linha
                <input className={`${CAMPO} mt-1.5 font-normal`} value={l.rodape.regiao} onChange={(e) => setL({ ...l, rodape: { ...l.rodape, regiao: e.target.value } })} />
              </label>
              <label className={ROTULO}>Segunda linha
                <input className={`${CAMPO} mt-1.5 font-normal`} value={l.rodape.envio} onChange={(e) => setL({ ...l, rodape: { ...l.rodape, envio: e.target.value } })} />
              </label>
            </div>
          </Bloco>
        </div>

        <div className="min-w-0 space-y-3 md:space-y-4">
          <Bloco titulo="Brindes e combos">
            <p className={ROTULO}>Categorias de brindes</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {categorias.map((nome) => {
                const ativo = l.categoriasBrindes.includes(nome);
                return (
                  <li key={nome}>
                    <button type="button" aria-pressed={ativo} onClick={() => alternarBrindes(nome)} className={`min-h-11 rounded-full px-4 text-[14px] font-medium ring-1 ${ativo ? 'bg-acento text-sobre-acento ring-acento-forte' : 'bg-superficie ring-linha'}`}>{nome}</button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-1.5 text-[13px] leading-snug text-suave">Vão para "Brindes para seus clientes", com combos. Saem das categorias comuns.</p>

            <p id="loja-combos" className={`${ROTULO} mt-5`}>Combos</p>
            <ul className="mt-2 space-y-2">
              {l.combos.map((c, i) => (
                <li key={i} className="flex items-end gap-2">
                  <label className="block min-w-0 flex-1 text-[14px] font-medium">Unidades
                    <input inputMode="numeric" className={`${campo(ec.combos)} mt-1 font-normal`} value={c.quantidade || ''} onChange={(e) => mudarCombo(i, 'quantidade', e.target.value)} />
                  </label>
                  <label className="block min-w-0 flex-1 text-[14px] font-medium">Desconto (%)
                    <input inputMode="numeric" className={`${campo(ec.combos)} mt-1 font-normal`} value={String(c.desconto)} onChange={(e) => mudarCombo(i, 'desconto', e.target.value)} />
                  </label>
                  <button type="button" onClick={() => setL({ ...l, combos: l.combos.filter((_, j) => j !== i) })} aria-label={`Tirar o combo de ${c.quantidade}`} className="grid size-12 shrink-0 place-items-center rounded-full text-suave ring-1 ring-texto/20"><X size={16} /></button>
                </li>
              ))}
            </ul>
            <AvisoErro texto={ec.combos} />
            {l.combos.length < MAX_COMBOS && (
              <button type="button" onClick={() => setL({ ...l, combos: [...l.combos, { quantidade: 0, desconto: 0 }] })} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full bg-superficie px-4 text-[15px] font-semibold ring-1 ring-texto/20">
                <Plus size={18} /> Adicionar combo
              </button>
            )}
          </Bloco>

          <Bloco titulo="Avisos de promoção">
            <p className="text-[13px] leading-snug text-suave">Aparecem no topo da categoria. O desconto é dado no WhatsApp, a sacola não muda.</p>
            <ul className="mt-3 space-y-3">
              {l.avisos.map((a, i) => (
                <li key={a.id} id={`loja-aviso-${i}`} className="rounded-xl bg-superficie-2/60 p-3 ring-1 ring-linha">
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1"><Interruptor rotulo={a.etiqueta || a.titulo || 'Aviso'} ligado={a.ativo} mudar={(v) => mudarAviso(i, 'ativo', v)} /></div>
                    <button type="button" onClick={() => setL({ ...l, avisos: l.avisos.filter((_, j) => j !== i) })} aria-label="Apagar o aviso" className="grid size-11 shrink-0 place-items-center rounded-full text-suave"><X size={18} /></button>
                  </div>
                  <div className="mt-2 grid gap-3">
                    <label className={ROTULO}>Categoria
                      <select className={`${campo(ec.avisos[i] && !a.categoria)} mt-1.5 font-normal`} value={a.categoria} onChange={(e) => mudarAviso(i, 'categoria', e.target.value)}>
                        <option value="" disabled hidden>Escolha a categoria</option>
                        {categorias.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <label className={ROTULO}>Etiqueta
                        <input className={`${CAMPO} mt-1.5 font-normal`} value={a.etiqueta} onChange={(e) => mudarAviso(i, 'etiqueta', e.target.value)} placeholder="Kit de Natal" />
                      </label>
                      <label className={ROTULO}>Título
                        <input className={`${CAMPO} mt-1.5 font-normal`} value={a.titulo} onChange={(e) => mudarAviso(i, 'titulo', e.target.value)} />
                      </label>
                      <label className={ROTULO}>Mínimo de peças
                        <input inputMode="numeric" className={`${CAMPO} mt-1.5 font-normal`} value={a.minimo || ''} onChange={(e) => mudarAviso(i, 'minimo', numero(e.target.value))} />
                      </label>
                      <label className={ROTULO}>Desconto (%)
                        <input inputMode="numeric" className={`${CAMPO} mt-1.5 font-normal`} value={a.desconto || ''} onChange={(e) => mudarAviso(i, 'desconto', numero(e.target.value))} />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Cor do aviso">
                      {CORES_DE_FUNDO.map((c) => (
                        <button key={c.cor} type="button" onClick={() => mudarAviso(i, 'fundo', c.cor)} aria-pressed={a.fundo === c.cor} aria-label={c.nome} className={`size-11 rounded-full ring-1 ring-texto/20 ${a.fundo === c.cor ? 'outline-2 outline-offset-2 outline-texto' : ''}`} style={{ background: c.cor }} />
                      ))}
                    </div>
                    <p className="text-[13px] text-suave">No site: "Leve {a.minimo || '?'} peças ou mais e ganhe {a.desconto || '?'}% de desconto."</p>
                  </div>
                  <AvisoErro texto={ec.avisos[i]} />
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => setL({ ...l, avisos: [...l.avisos, avisoVazio(novoId('aviso'))] })} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-superficie px-4 text-[15px] font-semibold ring-1 ring-texto/20">
              <Plus size={18} /> Novo aviso
            </button>
          </Bloco>
        </div>
      </div>

      <BarraSalvar erros={erros} conflito={conflito} recarregar={recarregar} ocupado={ocupado} alterado={alterado} salvar={enviar} />
    </main>
  );
}

function limparPortas(l: Loja): Loja['portas'] {
  const limpa = (p: Loja['portas']['voce']) => ({ titulo: p.titulo.trim(), texto: p.texto.trim(), acao: p.acao.trim() });
  return { voce: limpa(l.portas.voce), brindes: limpa(l.portas.brindes) };
}
