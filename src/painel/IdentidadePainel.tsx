import { DownloadSimple, House, List, MagnifyingGlass, ShoppingBag, UploadSimple } from '@phosphor-icons/react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import { toast } from 'sonner';
import { Logo } from '../components/Botoes';
import type { ArquivoCatalogo } from '../lib/catalogo';
import { loja } from '../lib/loja';
import { completarMarca, corValida, desenhoDaLogo, NOME_MAXIMO, poucoContraste, textoSobre, variaveisDaMarca, type DesenhoLogo, type Marca } from '../lib/marca';
import { ROTULO } from './estilos';
import { BarraSalvar } from './BannersPainel';
import { Aviso, campo } from './Ficha';
import { carregarImagem, gerarIcone, prepararLogo, type LogoPreparada } from './foto';
import { ErroPainel } from './github';
import { arquivoDaMarca, caminhoDaMarca, errosDaMarca, marcaSemErros, normalizarCor, precisaDeIcones, type ErrosDaMarca } from './identidade';
import { CoresDaIdentidade } from './CoresRapidas';

export type PedidoMarca = { original: Marca; marca: Marca; imagens: { caminho: string; base64: string }[]; apagar: string[] };

type Props = {
  arquivo: ArquivoCatalogo;
  urlImagem: (caminho: string) => string | null;
  salvar: (pedido: PedidoMarca) => Promise<void>;
  recarregar: () => void;
  avisarAlterado: (alterado: boolean) => void;
  // Volta ao último salvo (o Painel recria a tela).
  descartar: () => void;
};

type Tela = 'computador' | 'celular';

export function IdentidadePainel({ arquivo, urlImagem, salvar, recarregar, avisarAlterado, descartar }: Props) {
  const inicial = useMemo(() => completarMarca(arquivo.marca), [arquivo]);
  const [m, setM] = useState<Marca>(inicial);
  const [logo, setLogo] = useState<LogoPreparada | null>(null);
  const [tela, setTela] = useState<Tela>(() => (matchMedia('(min-width: 768px)').matches ? 'computador' : 'celular'));
  const [tentou, setTentou] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [conflito, setConflito] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [baixando, setBaixando] = useState(false);
  useEffect(() => () => { if (logo) URL.revokeObjectURL(logo.url); }, [logo]);

  const alterado = !!logo || JSON.stringify(m) !== JSON.stringify(inicial);
  useEffect(() => avisarAlterado(alterado), [alterado, avisarAlterado]);
  const ec: ErrosDaMarca = tentou ? errosDaMarca(m) : {};
  const mudar = <K extends keyof Marca>(chave: K, valor: Marca[K]) => setM((atual) => ({ ...atual, [chave]: valor }));

  // A prévia usa a cor salva enquanto a digitada ainda não é uma cor completa.
  const cores = { corBarra: corValida(m.corBarra) ? m.corBarra : inicial.corBarra, corDestaque: corValida(m.corDestaque) ? m.corDestaque : inicial.corDestaque };
  const variaveis = variaveisDaMarca(cores) as CSSProperties;
  const desenho: DesenhoLogo = logo
    ? { url: logo.url, proporcao: logo.proporcao, original: m.logoCores === 'original' }
    : desenhoDaLogo(m, (c) => urlImagem(c) ?? '');

  const escolherLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivoLogo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivoLogo) return;
    try {
      setLogo(await prepararLogo(arquivoLogo));
      setErros([]);
    } catch (falha) {
      setErros([(falha as Error).message]);
    }
  };

  const baixar = async () => {
    const url = urlImagem(inicial.logo);
    if (!url) return;
    setBaixando(true);
    try {
      const resposta = await fetch(url);
      if (!resposta.ok) throw new Error(String(resposta.status));
      const endereco = URL.createObjectURL(await resposta.blob());
      const link = document.createElement('a');
      link.href = endereco;
      link.download = `logo.${inicial.logo.split('.').pop()}`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(endereco), 30_000);
    } catch {
      toast.error('Não foi possível baixar. Se a logo acabou de ser salva, espere 1 a 2 minutos e tente de novo.');
    } finally {
      setBaixando(false);
    }
  };

  const enviar = async () => {
    setTentou(true);
    setErros([]);
    setConflito(false);
    const problemas = errosDaMarca(m);
    if (!marcaSemErros(problemas)) {
      const alvo = problemas.nome ? 'marca-nome' : problemas.corBarra ? 'marca-barra' : 'marca-destaque';
      const el = document.getElementById(alvo);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      return;
    }
    setOcupado(true);
    try {
      const versao = Date.now().toString(36);
      const final: Marca = { ...m, nome: m.nome.trim() };
      const imagens: PedidoMarca['imagens'] = [];
      const apagar: string[] = [];
      const trocar = (antigo: string, novo: string, base64: string) => {
        imagens.push({ caminho: novo, base64 });
        if (arquivoDaMarca(antigo) && antigo !== novo) apagar.push(antigo);
      };
      if (logo) {
        final.logo = caminhoDaMarca('logo', logo.extensao, versao);
        final.proporcao = logo.proporcao;
        trocar(inicial.logo, final.logo, logo.base64);
      }
      if (precisaDeIcones(inicial, final, !!logo)) {
        const img = logo?.img ?? await carregarImagem(urlImagem(inicial.logo) ?? '');
        const corDaLogo = final.logoCores === 'texto' ? textoSobre(final.corBarra) : null;
        final.icone = caminhoDaMarca('icone', 'png', versao);
        final.favicon = caminhoDaMarca('favicon', 'png', versao);
        trocar(inicial.icone, final.icone, await gerarIcone(img, final.proporcao, 180, final.corBarra, corDaLogo));
        trocar(inicial.favicon, final.favicon, await gerarIcone(img, final.proporcao, 64, final.corBarra, corDaLogo));
      }
      await salvar({ original: inicial, marca: final, imagens, apagar });
      setTentou(false);
    } catch (falha) {
      if (falha instanceof ErroPainel && falha.tipo === 'conflito') setConflito(true);
      setErros([falha instanceof Error ? falha.message : 'Não foi possível salvar. Tente de novo.']);
    } finally {
      setOcupado(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-4 md:px-6">
      <h1 className="titulo text-[24px] md:text-[30px]">Identidade</h1>

      <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-start md:gap-4">
        <div className="min-w-0 divide-y divide-linha rounded-2xl bg-superficie px-4 ring-1 ring-linha">
          <div className="py-5">
            <label className={ROTULO}>Nome da loja
              <input id="marca-nome" maxLength={NOME_MAXIMO} className={`${campo(ec.nome)} mt-1.5 font-normal`} value={m.nome} onChange={(e) => mudar('nome', e.target.value)} aria-invalid={!!ec.nome} />
            </label>
            <Aviso texto={ec.nome} />
          </div>

          <div className="py-5">
            <p className={ROTULO}>Logo</p>
            <div className="mt-1.5 flex items-center gap-3">
              <span style={variaveis} className="grid h-20 w-24 shrink-0 place-items-center rounded-xl bg-barra text-sobre-barra ring-1 ring-linha">
                <Logo className="max-w-[72px] h-12" desenho={desenho} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <label className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-superficie px-4 text-[15px] font-semibold ring-1 ring-texto/20">
                  <UploadSimple size={20} /> Trocar logo
                  <input type="file" accept="image/svg+xml,image/png,image/jpeg,.svg" className="sr-only" onChange={escolherLogo} />
                </label>
                <button type="button" onClick={baixar} disabled={baixando} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-medium disabled:opacity-50">
                  <DownloadSimple size={20} /> {baixando ? 'Baixando...' : 'Baixar logo'}
                </button>
              </div>
            </div>
            <p className="mt-2 text-[13px] text-suave">SVG ou PNG com fundo transparente.</p>
            <fieldset className="mt-3 space-y-2">
              <legend className="sr-only">Cores da logo</legend>
              {([['texto', 'Pintar na cor do texto da barra'], ['original', 'Usar as cores originais']] as const).map(([valor, nome]) => (
                <label key={valor} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 ring-1 ${m.logoCores === valor ? 'bg-acento/15 ring-acento-escuro' : 'ring-linha'}`}>
                  <input type="radio" name="logo-cores" checked={m.logoCores === valor} onChange={() => mudar('logoCores', valor)} className="size-5 accent-[var(--color-acento-escuro)]" />
                  <span className="text-[15px] font-medium">{nome}</span>
                </label>
              ))}
            </fieldset>
          </div>

          <div className="space-y-4 py-5">
            <div>
              <CampoCor id="marca-barra" rotulo="Cor da barra" ajuda="Topo, rodapé e barra de baixo no celular." valor={m.corBarra} erro={ec.corBarra} mudar={(v) => mudar('corBarra', v)} />
              <CoresDaIdentidade arquivo={arquivo} atual={m.corBarra} escolher={(cor) => mudar('corBarra', cor)} />
            </div>
            <div>
              <CampoCor id="marca-destaque" rotulo="Cor de destaque" ajuda="Botões e seleção." valor={m.corDestaque} erro={ec.corDestaque} mudar={(v) => mudar('corDestaque', v)} />
              <CoresDaIdentidade arquivo={arquivo} atual={m.corDestaque} escolher={(cor) => mudar('corDestaque', cor)} />
            </div>
          </div>
        </div>

        <section className="min-w-0 rounded-2xl bg-superficie p-4 ring-1 ring-linha md:sticky md:top-3">
          <div role="tablist" aria-label="Prévia" className="mb-4 inline-flex rounded-full bg-superficie-2 p-1">
            {(['computador', 'celular'] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tela === t} onClick={() => setTela(t)} className={`min-h-10 rounded-full px-4 text-[15px] font-semibold ${tela === t ? 'bg-superficie shadow-sm ring-1 ring-linha' : 'text-suave'}`}>
                {t === 'computador' ? 'Computador' : 'Celular'}
              </button>
            ))}
          </div>
          {tela === 'computador'
            ? <Escala largura={1200}><SiteFalso nome={m.nome.trim() || inicial.nome} desenho={desenho} variaveis={variaveis} celular={false} /></Escala>
            : <div className="mx-auto max-w-[300px]"><Escala largura={390}><SiteFalso nome={m.nome.trim() || inicial.nome} desenho={desenho} variaveis={variaveis} celular /></Escala></div>}
        </section>
      </div>

      <BarraSalvar erros={erros} conflito={conflito} recarregar={recarregar} ocupado={ocupado} alterado={alterado} salvar={enviar} descartar={descartar} />
    </main>
  );
}

export function CampoCor({ id, rotulo, ajuda, valor, erro, mudar }: { id: string; rotulo: string; ajuda: string; valor: string; erro?: string; mudar: (v: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className={ROTULO}>{rotulo}</label>
      <p className="text-[13px] text-suave">{ajuda}</p>
      <div className="mt-1.5 flex gap-2">
        <input type="color" aria-label={`Escolher ${rotulo.toLowerCase()}`} value={corValida(valor) ? valor : '#000000'} onChange={(e) => mudar(e.target.value)} className="h-[52px] w-16 shrink-0 cursor-pointer rounded-xl border border-linha bg-superficie p-1" />
        <input id={id} className={`${campo(erro)} font-mono font-normal uppercase`} value={valor} maxLength={7} onChange={(e) => mudar(e.target.value.trim())} onBlur={(e) => mudar(normalizarCor(e.target.value))} aria-invalid={!!erro} autoCapitalize="none" spellCheck={false} />
      </div>
      <Aviso texto={erro} />
      {!erro && corValida(valor) && poucoContraste(valor) && <p className="mt-1.5 text-[13px] font-medium text-amber-900">Cor de meio-tom: o texto por cima dela fica difícil de ler. Prefira um tom mais claro ou mais escuro.</p>}
    </div>
  );
}

// Mostra o conteúdo na largura de uma tela de verdade, reduzido para caber.
function Escala({ largura, children }: { largura: number; children: React.ReactNode }) {
  const caixa = useRef<HTMLDivElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [altura, setAltura] = useState(0);
  useLayoutEffect(() => {
    const el = caixa.current;
    const dentro = conteudo.current;
    if (!el || !dentro) return;
    const medir = () => {
      setEscala(Math.min(1, el.clientWidth / largura));
      setAltura(dentro.offsetHeight);
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    obs.observe(dentro);
    return () => obs.disconnect();
  }, [largura]);
  return (
    <div ref={caixa} className="w-full">
      <div className="relative overflow-hidden rounded-xl ring-1 ring-linha" style={{ height: altura * escala, width: largura * escala }}>
        <div ref={conteudo} className="absolute left-0 top-0 origin-top-left" style={{ width: largura, transform: `scale(${escala})` }}>{children}</div>
      </div>
    </div>
  );
}

// Um pedaço do site com as cores e a logo escolhidas (não é o site de verdade).
function SiteFalso({ nome, desenho, variaveis, celular }: { nome: string; desenho: DesenhoLogo; variaveis: CSSProperties; celular: boolean }) {
  const { portas } = loja();
  const marcaNoTopo = (
    <span className="flex items-center gap-2.5">
      <Logo className="h-9" desenho={desenho} />
      <span className="titulo whitespace-nowrap text-[17px]">{nome}</span>
    </span>
  );
  const cartao = (titulo: string, texto: string, acao: string, botao: boolean) => (
    <div className="rounded-2xl bg-superficie p-5 ring-1 ring-linha">
      <p className="titulo text-[20px]">{titulo}</p>
      <p className="mt-1 text-[15px] text-suave">{texto}</p>
      {botao
        ? <span className="mt-4 inline-flex h-11 items-center rounded-full bg-acento px-5 text-[15px] font-semibold text-sobre-acento">{acao}</span>
        : <span className="mt-4 inline-flex h-11 items-center text-[15px] font-semibold text-acento-escuro">{acao} →</span>}
    </div>
  );
  return (
    <div style={variaveis} className="pointer-events-none select-none bg-fundo text-texto" aria-hidden>
      {celular
        ? <header className="flex h-14 justify-center bg-barra text-sobre-barra">{marcaNoTopo}</header>
        : (
          <header className="flex h-16 items-center justify-between bg-barra px-8 text-sobre-barra">
            {marcaNoTopo}
            <span className="flex items-center gap-6 text-[15px] font-medium">
              <span>Início</span><span>Categorias</span><span className="inline-flex items-center gap-1.5"><MagnifyingGlass size={18} /> Buscar</span><ShoppingBag size={22} />
            </span>
          </header>
        )}
      <div className={celular ? 'space-y-3 p-4' : 'p-8'}>
        <div className={`grid place-items-center rounded-2xl bg-superficie-2 text-[15px] text-suave ${celular ? 'h-[150px]' : 'h-[240px]'}`}>Banner</div>
        {loja().vendeBrindes && <div className={celular ? 'space-y-3' : 'mt-5 grid grid-cols-2 gap-4'}>
          {cartao(portas.voce.titulo, portas.voce.texto, portas.voce.acao, true)}
          {cartao(portas.brindes.titulo, portas.brindes.texto, portas.brindes.acao, false)}
        </div>}
      </div>
      {celular
        ? (
          <nav className="grid grid-cols-4 border-t border-barra-linha bg-barra py-2 text-sobre-barra">
            {[[<House key="i" size={22} weight="fill" />, 'Início'], [<List key="c" size={22} />, 'Categorias'], [<MagnifyingGlass key="b" size={22} />, 'Buscar'], [<ShoppingBag key="s" size={22} />, 'Sacola']].map(([icone, rotulo]) => (
              <span key={String(rotulo)} className="flex flex-col items-center gap-0.5 text-[12px] font-medium">{icone}{rotulo}</span>
            ))}
          </nav>
        )
        : (
          <footer className="flex items-center gap-3 bg-barra px-8 py-8 text-sobre-barra">
            <Logo className="h-12" desenho={desenho} />
            <span className="titulo text-[18px]">{nome}</span>
          </footer>
        )}
    </div>
  );
}
