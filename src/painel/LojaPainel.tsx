import { Plus, X } from '@phosphor-icons/react';
import { useEffect, useMemo, useState } from 'react';
import type { ArquivoCatalogo } from '../lib/catalogo';
import { completarLoja, type Loja } from '../lib/loja';
import { CAMPO, ROTULO } from './estilos';
import { errosDaLoja, errosDosNomes, lojaSemErros, type ErrosDaLoja } from './banners';
import { BarraSalvar } from './BannersPainel';
import { Aviso as AvisoErro, campo } from './Ficha';
import { ErroPainel } from './github';

const MAX_COMBOS = 3;
const MAX_ANTES_DE_PEDIR = 8;

// "Antes de pedir": a tela mostra pelo menos estes itens. Os que ficam em branco são só a
// sugestão em cinza (placeholder) e não vão para o site (limparItens descarta).
const ITENS_SUGERIDOS = 4;
export const SUGESTOES_ANTES_DE_PEDIR = [
  { titulo: 'Ex.: Garantia', texto: 'Ex.: A garantia cobre defeitos de fabricação por 30 dias. Não cobre quedas, mau uso ou exposição ao calor.' },
  { titulo: 'Ex.: Prazo de produção', texto: 'Ex.: Os pedidos ficam prontos em até 7 dias úteis. Peças personalizadas podem levar mais tempo.' },
  { titulo: 'Ex.: Cuidados com a peça', texto: 'Ex.: Evite sol direto e calor intenso, que podem deformar o material.' },
  { titulo: 'Ex.: Cores e acabamento', texto: 'Ex.: As cores podem variar um pouco em relação à foto. Pequenas marcas de camada fazem parte da impressão 3D.' },
  { titulo: 'Ex.: Entrega e retirada', texto: 'Ex.: Retirada combinada ou entrega na região. Enviamos para todo o Brasil.' },
  { titulo: 'Ex.: Personalização', texto: 'Ex.: Fazemos peças com nome, cor e tamanho do seu jeito. Chame no WhatsApp para combinar.' },
];
const vazio = (i: { titulo: string; texto: string }) => !i.titulo.trim() && !i.texto.trim();

type Props = {
  arquivo: ArquivoCatalogo;
  // renomes = { nome antigo: nome novo } das categorias.
  salvar: (original: Loja, loja: Loja, renomes: Record<string, string>) => Promise<void>;
  recarregar: () => void;
  avisarAlterado: (alterado: boolean) => void;
  // Volta ao último salvo (o Painel recria a tela).
  descartar: () => void;
};

// Número digitado no campo: vazio vira 0, para o erro aparecer no lugar certo.
const numero = (texto: string) => Number(texto.replace(/\D/g, '')) || 0;

export function LojaPainel({ arquivo, salvar, recarregar, avisarAlterado, descartar }: Props) {
  const inicial = useMemo(() => completarLoja(arquivo.loja), [arquivo]);
  const [l, setL] = useState<Loja>(inicial);
  const nomesIniciais = useMemo(() => arquivo.categorias.map((c) => c.nome), [arquivo]);
  const [nomes, setNomes] = useState<string[]>(nomesIniciais);
  const errosNomes = errosDosNomes(nomes);
  const [tentou, setTentou] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [conflito, setConflito] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const alterado = JSON.stringify(l) !== JSON.stringify(inicial) || nomes.some((n, i) => n.trim() !== nomesIniciais[i]);
  useEffect(() => avisarAlterado(alterado), [alterado, avisarAlterado]);
  const ec: ErrosDaLoja = tentou ? errosDaLoja(l) : {};

  const mudarPorta = (qual: 'voce' | 'brindes', chave: 'titulo' | 'texto' | 'acao', valor: string) =>
    setL({ ...l, portas: { ...l.portas, [qual]: { ...l.portas[qual], [chave]: valor } } });
  // O item pode ser uma das linhas sugeridas (ainda fora da lista): a lista cresce até ele.
  // Linhas em branco no fim saem da lista, para "Descartar" não acender à toa.
  const itensNaTela = [...l.antesDePedir, ...Array.from({ length: Math.max(0, ITENS_SUGERIDOS - l.antesDePedir.length) }, () => ({ titulo: '', texto: '' }))];
  const mudarItem = (i: number, chave: 'titulo' | 'texto', valor: string) => {
    const itens = itensNaTela.map((item, j) => (j === i ? { ...item, [chave]: valor } : item));
    while (itens.length > inicial.antesDePedir.length && itens.length && vazio(itens[itens.length - 1])) itens.pop();
    setL({ ...l, antesDePedir: itens });
  };
  const mudarCombo = (i: number, chave: 'quantidade' | 'desconto', valor: string) =>
    setL({ ...l, combos: l.combos.map((c, j) => (j === i ? { ...c, [chave]: numero(valor) } : c)) });

  const enviar = async () => {
    setTentou(true);
    setErros([]);
    setConflito(false);
    const problemas = errosDaLoja(l);
    const iNome = errosNomes.findIndex(Boolean);
    if (iNome >= 0) {
      document.getElementById(`loja-categoria-${iNome}`)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    if (!lojaSemErros(problemas)) {
      const alvo = problemas.whatsapp ? 'loja-whatsapp' : problemas.instagram ? 'loja-instagram' : problemas.combos ? 'loja-combos' : 'loja-antes';
      document.getElementById(alvo)?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    setOcupado(true);
    try {
      const renomes = Object.fromEntries(nomes.map((n, i) => [nomesIniciais[i], n.trim()]).filter(([antigo, novo]) => antigo !== novo));
      await salvar(inicial, completarLoja({ ...l, portas: limparPortas(l), rodape: { regiao: l.rodape.regiao.trim(), envio: l.rodape.envio.trim() }, antesDePedir: limparItens(l) }), renomes);
      setTentou(false);
    } catch (falha) {
      if (falha instanceof ErroPainel && falha.tipo === 'conflito') setConflito(true);
      setErros([falha instanceof Error ? falha.message : 'Não foi possível salvar. Tente de novo.']);
    } finally {
      setOcupado(false);
    }
  };

  const categorias = arquivo.categorias.map((c) => c.nome);

  const campoTexto = (rotulo: string, valor: string, mudar: (v: string) => void) => (
    <label className={ROTULO}>{rotulo}
      <input className={`${CAMPO} mt-1.5 font-normal`} value={valor} onChange={(e) => mudar(e.target.value)} />
    </label>
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:px-6">
      <h1 className="titulo text-[24px] md:text-[30px]">Loja</h1>

      <div className="mt-4 divide-y divide-linha rounded-2xl bg-superficie px-4 ring-1 ring-linha md:px-6">
        <Secao titulo="Tipo de venda" ajuda="Com brindes, o site tem a página de brindes, os combos com desconto e os dois cartões do início.">
          <div role="radiogroup" aria-label="Tipo de venda" className="grid gap-2 md:grid-cols-2">
            {([[false, 'Só peças', 'Um catálogo comum, sem combos.'], [true, 'Peças e brindes com combo', 'Brindes em quantidade com desconto.']] as const).map(([valor, nome, texto]) => (
              <label key={nome} className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ${l.vendeBrindes === valor ? 'ring-2 ring-acento-escuro' : 'ring-linha'}`}>
                <input type="radio" name="tipo-de-venda" className="mt-1 size-4 accent-[var(--color-acento-escuro)]" checked={l.vendeBrindes === valor} onChange={() => setL({ ...l, vendeBrindes: valor })} />
                <span><span className="block text-[15px] font-semibold">{nome}</span><span className="block text-[13px] text-suave">{texto}</span></span>
              </label>
            ))}
          </div>
        </Secao>

        <Secao titulo="Categorias" ajuda="Mude o nome e salve. As peças, os banners e a categoria de brindes acompanham.">
          {nomes.length ? (
            <ul className="space-y-2">
              {nomes.map((n, i) => (
                <li key={nomesIniciais[i]}>
                  <label className="flex items-center gap-3">
                    <span className="sr-only">Nome da categoria {nomesIniciais[i]}</span>
                    <input id={`loja-categoria-${i}`} className={`${campo(tentou ? errosNomes[i] : undefined)} font-normal`} value={n} maxLength={40} onChange={(e) => setNomes(nomes.map((v, j) => (j === i ? e.target.value : v)))} aria-invalid={tentou && !!errosNomes[i]} />
                    <span className="w-[72px] shrink-0 text-right text-[13px] text-suave">{arquivo.categorias[i].produtos.length} {arquivo.categorias[i].produtos.length === 1 ? 'peça' : 'peças'}</span>
                  </label>
                  {tentou && <AvisoErro texto={errosNomes[i]} />}
                </li>
              ))}
            </ul>
          ) : <p className="text-[14px] text-suave">As categorias aparecem aqui depois da primeira peça.</p>}
        </Secao>

        <Secao titulo="Contato">
          <div className="grid gap-4 md:grid-cols-2">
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
        </Secao>

        {l.vendeBrindes && <>
        <Secao titulo="Início" ajuda="Os dois cartões abaixo dos banners.">
          <div className="space-y-6">
            {(['voce', 'brindes'] as const).map((qual) => (
              <fieldset key={qual}>
                <legend className="mb-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-suave">{qual === 'voce' ? 'Para você' : 'Brindes'}</legend>
                <div className="grid gap-4 md:grid-cols-2">
                  {campoTexto('Título', l.portas[qual].titulo, (v) => mudarPorta(qual, 'titulo', v))}
                  {campoTexto('Nome do Botão', l.portas[qual].acao, (v) => mudarPorta(qual, 'acao', v))}
                  <div className="md:col-span-2">{campoTexto('Frase', l.portas[qual].texto, (v) => mudarPorta(qual, 'texto', v))}</div>
                </div>
              </fieldset>
            ))}
          </div>
        </Secao>

        <Secao titulo="Brindes e combos">
          <label className={ROTULO}>Qual a categoria que estão seus brindes
            <select className={`${CAMPO} mt-1.5 block font-normal md:max-w-sm`} value={l.categoriasBrindes[0] ?? ''} onChange={(e) => setL({ ...l, categoriasBrindes: e.target.value ? [e.target.value] : [] })}>
              <option value="">Nenhuma</option>
              {categorias.map((nome) => <option key={nome} value={nome}>{nome}</option>)}
            </select>
          </label>

          <p id="loja-combos" className={`${ROTULO} mt-6`}>Combos Promocionais</p>
          <ul className="mt-2 grid gap-2 md:grid-cols-3">
            {l.combos.map((c, i) => (
              <li key={i} className="flex items-end gap-2 rounded-xl bg-superficie-2/60 p-3 ring-1 ring-linha">
                <label className="block min-w-0 flex-1 text-[14px] font-medium">Unidades
                  <input inputMode="numeric" className={`${campo(ec.combos)} mt-1 px-3 font-normal`} value={c.quantidade || ''} onChange={(e) => mudarCombo(i, 'quantidade', e.target.value)} />
                </label>
                <label className="block min-w-0 flex-1 text-[14px] font-medium">Desconto
                  <span className="relative mt-1 block">
                    <input inputMode="numeric" className={`${campo(ec.combos)} pr-8 pl-3 font-normal`} value={String(c.desconto)} onChange={(e) => mudarCombo(i, 'desconto', e.target.value)} />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-normal text-suave">%</span>
                  </span>
                </label>
                <button type="button" onClick={() => setL({ ...l, combos: l.combos.filter((_, j) => j !== i) })} aria-label={`Tirar o combo de ${c.quantidade}`} className="grid size-11 shrink-0 place-items-center rounded-full text-suave"><X size={16} /></button>
              </li>
            ))}
            {l.combos.length < MAX_COMBOS && (
              <li>
                <button type="button" onClick={() => setL({ ...l, combos: [...l.combos, { quantidade: 0, desconto: 0 }] })} className="inline-flex size-full min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-linha px-4 text-[15px] font-semibold text-suave">
                  <Plus size={18} /> Adicionar combo
                </button>
              </li>
            )}
          </ul>
          <AvisoErro texto={ec.combos} />
        </Secao>
        </>}

        <Secao titulo="Rodapé">
          <div className="grid gap-4 md:grid-cols-2">
            {campoTexto('Primeira linha', l.rodape.regiao, (v) => setL({ ...l, rodape: { ...l.rodape, regiao: v } }))}
            {campoTexto('Segunda linha', l.rodape.envio, (v) => setL({ ...l, rodape: { ...l.rodape, envio: v } }))}
          </div>
        </Secao>

        <Secao titulo="Antes de pedir" ajuda="Garantia, prazos, cuidados. Aparece no início do site e em cada produto. O texto em cinza é só sugestão e não vai para o site: preencha o que quiser e deixe o resto em branco. Tudo em branco, a seção some.">
          <ul id="loja-antes" className="space-y-3">
            {itensNaTela.map((item, i) => (
              <li key={i} className="flex items-start gap-2 rounded-xl bg-superficie-2/60 p-3 ring-1 ring-linha">
                <div className="min-w-0 flex-1 space-y-3">
                  <label className="block text-[14px] font-medium">Título
                    <input className={`${campo(ec.antesDePedir && !item.titulo.trim() ? ec.antesDePedir : undefined)} mt-1 font-normal`} value={item.titulo} placeholder={SUGESTOES_ANTES_DE_PEDIR[i % SUGESTOES_ANTES_DE_PEDIR.length].titulo} maxLength={60} onChange={(e) => mudarItem(i, 'titulo', e.target.value)} />
                  </label>
                  <label className="block text-[14px] font-medium">Texto
                    <textarea className={`${campo(ec.antesDePedir && !item.texto.trim() ? ec.antesDePedir : undefined)} mt-1 h-24 py-3 font-normal leading-relaxed`} value={item.texto} placeholder={SUGESTOES_ANTES_DE_PEDIR[i % SUGESTOES_ANTES_DE_PEDIR.length].texto} maxLength={800} onChange={(e) => mudarItem(i, 'texto', e.target.value)} />
                  </label>
                </div>
                {i < l.antesDePedir.length && !vazio(item) ? <button type="button" onClick={() => setL({ ...l, antesDePedir: l.antesDePedir.filter((_, j) => j !== i) })} aria-label={`Tirar o item ${item.titulo || i + 1}`} className="grid size-11 shrink-0 place-items-center rounded-full text-suave"><X size={16} /></button> : <span className="size-11 shrink-0" />}
              </li>
            ))}
          </ul>
          {itensNaTela.length < MAX_ANTES_DE_PEDIR && (
            <button type="button" onClick={() => setL({ ...l, antesDePedir: [...itensNaTela, { titulo: '', texto: '' }] })} className={`mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-linha px-4 text-[15px] font-semibold text-suave`}>
              <Plus size={18} /> Adicionar item
            </button>
          )}
          <AvisoErro texto={ec.antesDePedir} />
        </Secao>
      </div>

      <BarraSalvar erros={erros} conflito={conflito} recarregar={recarregar} ocupado={ocupado} alterado={alterado} salvar={enviar} descartar={descartar} />
    </main>
  );
}

// Uma linha da tela: nome da seção à esquerda (em cima no celular), campos à direita.
function Secao({ titulo, ajuda, children }: { titulo: string; ajuda?: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-3 py-5 md:grid-cols-[200px_minmax(0,1fr)] md:gap-8 md:py-7">
      <div>
        <h2 className="text-[16px] font-semibold">{titulo}</h2>
        {ajuda && <p className="mt-0.5 text-[13px] leading-snug text-suave">{ajuda}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

// Tira espaços e descarta itens totalmente vazios.
function limparItens(l: Loja): Loja['antesDePedir'] {
  return l.antesDePedir.map((i) => ({ titulo: i.titulo.trim(), texto: i.texto.trim() })).filter((i) => i.titulo || i.texto);
}

function limparPortas(l: Loja): Loja['portas'] {
  const limpa = (p: Loja['portas']['voce']) => ({ titulo: p.titulo.trim(), texto: p.texto.trim(), acao: p.acao.trim() });
  return { voce: limpa(l.portas.voce), brindes: limpa(l.portas.brindes) };
}
