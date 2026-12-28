import { ArrowLeft, Images, Package, Palette, Question, SignOut, Storefront } from '@phosphor-icons/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Botao, BotaoLink, IconeWhats, Logo } from '../components/Botoes';
import { normalizar } from '../lib/catalogo';
import { definirLoja, nomeDoDestino, type Banner, type Loja } from '../lib/loja';
import { aplicarBanner, aplicarLoja, descreverBanner, mesmaLoja, mesmoBanner, moverBanner, removerBanner, renomearCategorias } from './banners';
import { FichaBanner, ListaBanners, type PedidoBanner } from './BannersPainel';
import { LojaPainel } from './LojaPainel';
import { IdentidadePainel, type PedidoMarca } from './IdentidadePainel';
import { aplicarMarcaNoArquivo, mesmaMarca } from './identidade';
import { aplicarMarca, completarMarca, desenhoDaLogo, marcaDoModelo, type DesenhoLogo } from '../lib/marca';
import { tipoDaImagem } from '../demo';
import { imagemDemo } from '../demo';
import { AvisoPedidos, Sino, TelaCadastros, useCadastros } from './Cadastros';
import { BotaoLojas, TelaLojas } from './Lojas';
import { AlertaDeErros, AvisoDeFalha, BotaoErros, TelaErros, useErros } from './CentralDeErros';
import { avisarErro, LOJA, primeiroNome } from './nuvem';
import { descreverAparelho, linkDeAjuda } from './ajuda';
import { FaixaMensalidade, useMensalidade } from './Mensalidade';
import type { Conta } from './Portao';
import { Ficha, type Pedido } from './Ficha';
import { comoFalha, definirAdmin, ErroPainel, FalhaDoServidor, gravar, lerDados, RAMO, type Dados } from './github';
import { FILTROS_INICIAIS, Lista, type FiltrosLista } from './Lista';
import { acharPeca, aplicarPeca, descreverMudanca, ehPecaDeExemplo, gerarCodigo, mesmaPeca, removerPeca, tirarExemplos, type Localizada } from './pecas';

const AVISO_PUBLICACAO = RAMO === 'main' ? 'Aparece no site em 1 a 2 minutos.' : 'Modo de teste: salvo só na branch teste, o site não muda.';
const MSG_PECA_MUDOU = 'Outra pessoa alterou esta peça agora há pouco. Recarregue a lista para ver a versão nova.';
const MSG_BANNER_MUDOU = 'Outra pessoa alterou este banner agora há pouco. Recarregue para ver a versão nova.';
const MSG_LOJA_MUDOU = 'Outra pessoa alterou a loja agora há pouco. Recarregue para ver a versão nova.';
const MSG_MARCA_MUDOU = 'Outra pessoa alterou a identidade agora há pouco. Recarregue para ver a versão nova.';
const MUDOU = [MSG_PECA_MUDOU, MSG_BANNER_MUDOU, MSG_LOJA_MUDOU, MSG_MARCA_MUDOU];

type Aba = 'pecas' | 'banners' | 'loja' | 'identidade';
type Tela = { tipo: 'lista' } | { tipo: 'ficha'; codigo: string | null } | { tipo: 'banner'; id: string | null } | { tipo: 'cadastros' } | { tipo: 'lojas' } | { tipo: 'erros' };

const ABAS: { valor: Aba; nome: string; icone: React.ReactNode }[] = [
  { valor: 'pecas', nome: 'Peças', icone: <Package size={18} /> },
  { valor: 'banners', nome: 'Banners', icone: <Images size={18} /> },
  { valor: 'loja', nome: 'Loja', icone: <Storefront size={18} /> },
  { valor: 'identidade', nome: 'Identidade', icone: <Palette size={18} /> },
];

// `conta` vem do Portao (login Google aprovado). Na demonstração não há conta.
export function Painel({ conta }: { conta?: Conta }) {
  // Nome que assina os commits. A chave do GitHub fica no Supabase (função catalogo-github).
  const nome = conta ? primeiroNome(conta.membro) : 'Demonstração';
  const [dados, setDados] = useState<Dados | null>(null);
  const [erroCarga, setErroCarga] = useState('');
  const [atualizando, setAtualizando] = useState(false);
  const [tela, setTela] = useState<Tela>({ tipo: 'lista' });
  const [aba, setAba] = useState<Aba>('pecas');
  const [filtros, setFiltros] = useState<FiltrosLista>(FILTROS_INICIAIS);
  // Onde a lista estava quando a ficha abriu, para voltar no mesmo ponto.
  const rolagemDaLista = useRef(0);
  const [fotosRecentes, setFotosRecentes] = useState<Map<string, string>>(new Map());
  const [versaoFotos] = useState(() => Date.now());
  const alterado = useRef(false);

  const avisarAlterado = useCallback((v: boolean) => { alterado.current = v; }, []);
  // Descartar: recria a tela em edição a partir do último salvo (muda a `key`).
  const [rodada, setRodada] = useState(0);
  const descartar = useCallback(() => { alterado.current = false; setRodada((r) => r + 1); }, []);
  const admin = !!conta?.membro.admin;
  const cadastros = useCadastros(admin);
  const erros = useErros(admin);
  const mensalidade = useMensalidade(!!conta && !admin, !!import.meta.env.VITE_DEMO);
  // Falha do servidor para o dono da loja: avisa o administrador e mostra o WhatsApp.
  const [falhaDoDono, setFalhaDoDono] = useState<{ avisado: boolean } | null>(null);
  const telaAtualRef = useRef('');
  const registrarFalha = useCallback((falha: unknown, mostrar: boolean) => {
    if (!(falha instanceof FalhaDoServidor) || admin) return;
    if (mostrar) setFalhaDoDono({ avisado: false });
    if (conta) void avisarErro(falha.motivo, falha.status, telaAtualRef.current, descreverAparelho(navigator.userAgent)).then((avisado) => setFalhaDoDono((f) => f && { avisado }));
  }, [admin, conta]);

  // Regras de combos e brindes da ficha seguem a loja do arquivo aberto.
  useEffect(() => { if (dados) definirLoja(dados.arquivo.loja); }, [dados]);
  // O painel usa as cores da marca salva (a prévia da aba Identidade mostra as não salvas).
  useEffect(() => { if (dados) aplicarMarca(dados.arquivo.marca, { titulo: false }); }, [dados]);

  const trocarAba = (nova: Aba) => {
    if (nova === aba) return;
    if (alterado.current && !confirm('Sair sem salvar as alterações?')) return;
    alterado.current = false;
    setAba(nova);
    scrollTo(0, 0);
  };

  // Acesso retirado ou sessão vencida: avisa e volta para a entrada do Google.
  const tratarAcesso = useCallback((falha: unknown) => {
    if (falha instanceof ErroPainel && falha.tipo === 'acesso') {
      toast.error(falha.message);
      void conta?.sair();
      return true;
    }
    return false;
  }, [conta]);

  const jaAbriu = useRef(false);
  const carregar = useCallback(async () => {
    setAtualizando(true);
    setErroCarga('');
    try {
      const lidos = await lerDados();
      setDados(lidos);
      // Loja recém-criada (logo e cores ainda as do modelo): começa pela Identidade, para o dono pôr a marca dele.
      if (!jaAbriu.current && marcaDoModelo(lidos.arquivo.marca)) setAba('identidade');
      jaAbriu.current = true;
    } catch (bruta) {
      const falha = comoFalha(bruta);
      if (tratarAcesso(falha)) return;
      setErroCarga(falha.message);
      registrarFalha(falha, false);
    } finally {
      setAtualizando(false);
    }
  }, [tratarAcesso, registrarFalha]);

  // Antes de carregar: a mensagem de falha depende de quem está usando.
  useEffect(() => { definirAdmin(admin); }, [admin]);
  useEffect(() => { void carregar(); }, [carregar]);

  // Sai da conta Google; a entrada volta a pedir o login.
  const sair = conta ? () => {
    if (alterado.current && !confirm('Sair sem salvar as alterações?')) return;
    void conta.sair();
  } : undefined;

  // O "voltar" do celular fecha a ficha em vez de sair do painel.
  useEffect(() => {
    const aoVoltar = () => {
      if (alterado.current && !confirm('Sair sem salvar as alterações?')) {
        history.pushState({ ficha: true }, '');
        return;
      }
      alterado.current = false;
      setTela({ tipo: 'lista' });
    };
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
  }, []);

  const abrirTela = (nova: Tela) => {
    history.pushState({ ficha: true }, '');
    alterado.current = false;
    rolagemDaLista.current = scrollY;
    setTela(nova);
    scrollTo(0, 0);
  };
  const abrir = (codigo: string | null) => abrirTela({ tipo: 'ficha', codigo });
  const abrirBanner = (id: string | null) => abrirTela({ tipo: 'banner', id });
  // Telas do administrador (Cadastros, Lojas e Erros): abrem por cima da lista, de qualquer tela.
  const abrirTelaAdmin = (tipo: 'cadastros' | 'lojas' | 'erros') => {
    if (tela.tipo === tipo) return false;
    if (tela.tipo !== 'lista' && alterado.current && !confirm('Sair sem salvar as alterações?')) return false;
    if (tela.tipo === 'lista') abrirTela({ tipo });
    else { alterado.current = false; setTela({ tipo }); scrollTo(0, 0); }
    return true;
  };
  const abrirCadastros = () => { if (abrirTelaAdmin('cadastros')) void cadastros.recarregar(); };
  const abrirErros = () => { if (abrirTelaAdmin('erros')) void erros.recarregar(); };

  useEffect(() => {
    if (tela.tipo === 'lista') scrollTo(0, rolagemDaLista.current);
  }, [tela.tipo]);

  const fecharFicha = () => {
    alterado.current = false;
    setTela({ tipo: 'lista' });
    if (history.state?.ficha) history.back();
  };

  const urlFoto = (codigo: string) => {
    const chave = normalizar(codigo);
    const recente = fotosRecentes.get(chave);
    if (recente) return recente;
    const arquivo = dados?.fotos.get(chave);
    return arquivo ? `${import.meta.env.BASE_URL}imagens/${encodeURIComponent(arquivo)}?v=${versaoFotos}` : null;
  };

  // Sempre parte da versão mais nova do GitHub. Se outra pessoa salvou outra peça, as duas
  // alterações ficam; só para se a mesma peça tiver mudado depois de aberta aqui.
  // `conferir` devolve a mensagem quando o que está sendo editado mudou no GitHub.
  const comVersaoAtual = async (conferir: ((atual: Dados) => string | null) | null, operacao: (atual: Dados) => Promise<Dados>) => {
    for (let tentativa = 0; ; tentativa++) {
      try {
        const atual = await lerDados();
        const mudou = conferir?.(atual);
        if (mudou) throw new ErroPainel('conflito', mudou);
        setDados(await operacao(atual));
        return;
      } catch (bruta) {
        const falha = comoFalha(bruta);
        const corrida = falha.tipo === 'conflito' && !MUDOU.includes(falha.message);
        if (corrida && tentativa < 2) continue;
        if (tratarAcesso(falha)) return;
        registrarFalha(falha, true);
        throw falha;
      }
    }
  };

  const pecaMudou = (original: Localizada | null) => (atual: Dados) => {
    if (!original) return null;
    const agora = acharPeca(atual.arquivo, original.peca.codigo);
    return !agora || !mesmaPeca(agora, original) ? MSG_PECA_MUDOU : null;
  };

  const salvar = async ({ original, peca, categoria, foto }: Pedido) => {
    let codigoSalvo = '';
    await comVersaoAtual(pecaMudou(original), async (atual) => {
      const codigo = original?.peca.codigo ?? gerarCodigo(atual.arquivo, categoria);
      const completa = { ...peca, codigo };
      const nomeFoto = `${codigo.toUpperCase()}.jpg`;
      const fotoAntiga = atual.fotos.get(normalizar(codigo));
      // Primeira peça de verdade: as peças de exemplo do modelo saem junto (com as fotos).
      const semExemplos = !original && !ehPecaDeExemplo(completa) ? tirarExemplos(atual.arquivo) : { arquivo: atual.arquivo, codigos: [] };
      const fotosDosExemplos = semExemplos.codigos.map((c) => atual.fotos.get(normalizar(c))).filter((f): f is string => !!f);
      const arquivo = aplicarPeca(semExemplos.arquivo, completa, categoria);
      const shaCommit = await gravar({
        shaBase: atual.shaCommit,
        arquivo,
        mensagem: descreverMudanca(original, { peca: completa, categoria }, !!foto, nome),
        fotoNova: foto ? { nome: nomeFoto, base64: foto } : undefined,
        apagarFotos: [...(foto && fotoAntiga && fotoAntiga !== nomeFoto ? [fotoAntiga] : []), ...fotosDosExemplos],
      });
      codigoSalvo = codigo;
      const fotos = new Map(atual.fotos);
      for (const c of semExemplos.codigos) fotos.delete(normalizar(c));
      if (foto) fotos.set(normalizar(codigo), nomeFoto);
      return { arquivo, shaCommit, fotos };
    });
    if (!codigoSalvo) return;
    if (foto) setFotosRecentes((m) => new Map(m).set(normalizar(codigoSalvo), `data:image/jpeg;base64,${foto}`));
    toast.success(`Salvo. ${AVISO_PUBLICACAO}`);
    fecharFicha();
  };

  const apagar = async (original: Localizada) => {
    const { codigo } = original.peca;
    let apagada = false;
    await comVersaoAtual(pecaMudou(original), async (atual) => {
      const arquivo = removerPeca(atual.arquivo, codigo);
      const fotoAntiga = atual.fotos.get(normalizar(codigo));
      const shaCommit = await gravar({
        shaBase: atual.shaCommit,
        arquivo,
        mensagem: `Apagar ${codigo} pelo painel (${nome})`,
        apagarFotos: fotoAntiga ? [fotoAntiga] : [],
      });
      apagada = true;
      const fotos = new Map(atual.fotos);
      fotos.delete(normalizar(codigo));
      return { arquivo, shaCommit, fotos };
    });
    if (!apagada) return;
    toast.success(`Peça apagada. ${AVISO_PUBLICACAO}`);
    fecharFicha();
  };

  /* ---------- banners ---------- */
  const bannerMudou = (original: Banner | null) => (atual: Dados) =>
    original && !mesmoBanner(atual.arquivo.banners?.find((b) => b.id === original.id), original) ? MSG_BANNER_MUDOU : null;

  const salvarBanner = async ({ original, banner }: PedidoBanner) => {
    let salvo = false;
    await comVersaoAtual(bannerMudou(original), async (atual) => {
      const arquivo = aplicarBanner(atual.arquivo, banner);
      const shaCommit = await gravar({ shaBase: atual.shaCommit, arquivo, mensagem: descreverBanner(original, banner, nome) });
      salvo = true;
      return { ...atual, arquivo, shaCommit };
    });
    if (!salvo) return;
    toast.success(`Banner salvo. ${AVISO_PUBLICACAO}`);
    fecharFicha();
  };

  const apagarBanner = async (original: Banner) => {
    let apagado = false;
    await comVersaoAtual(bannerMudou(original), async (atual) => {
      const arquivo = removerBanner(atual.arquivo, original.id);
      const shaCommit = await gravar({
        shaBase: atual.shaCommit,
        arquivo,
        mensagem: `Apagar o banner de ${nomeDoDestino(original.destino) || 'sem destino'} pelo painel (${nome})`,
      });
      apagado = true;
      return { ...atual, arquivo, shaCommit };
    });
    if (!apagado) return;
    toast.success(`Banner apagado. ${AVISO_PUBLICACAO}`);
    fecharFicha();
  };

  const mudarOrdem = async (id: string, direcao: -1 | 1) => {
    let mudou = false;
    await comVersaoAtual(null, async (atual) => {
      const arquivo = moverBanner(atual.arquivo, id, direcao);
      if (arquivo === atual.arquivo) return atual;
      const shaCommit = await gravar({ shaBase: atual.shaCommit, arquivo, mensagem: `Mudar a ordem dos banners pelo painel (${nome})` });
      mudou = true;
      return { ...atual, arquivo, shaCommit };
    });
    if (mudou) toast.success(`Ordem salva. ${AVISO_PUBLICACAO}`);
  };

  // Arte recém-enviada aparece na hora, antes de o site publicar.
  const urlImagem = (caminho: string) => {
    const recente = fotosRecentes.get(`banner:${caminho}`);
    if (recente) return recente;
    if (caminho.startsWith('imagens/')) {
      const codigo = caminho.slice('imagens/'.length).replace(/\.[^.]+$/, '');
      const foto = urlFoto(codigo);
      if (foto) return foto;
    }
    const demo = import.meta.env.VITE_DEMO ? imagemDemo(caminho) : null;
    return demo ?? `${import.meta.env.BASE_URL}${caminho}?v=${versaoFotos}`;
  };

  /* ---------- loja ---------- */
  const salvarLoja = async (original: Loja, loja: Loja, renomes: Record<string, string> = {}) => {
    let salva = false;
    const antigos = Object.keys(renomes);
    // Outra pessoa mudou a loja, ou a categoria que está sendo renomeada não existe mais com esse nome.
    const mudou = (atual: Dados) => (!mesmaLoja(atual.arquivo, { categorias: [], loja: original }) || antigos.some((a) => !atual.arquivo.categorias.some((c) => c.nome === a)) ? MSG_LOJA_MUDOU : null);
    await comVersaoAtual(mudou, async (atual) => {
      const arquivo = renomearCategorias(aplicarLoja(atual.arquivo, loja), renomes);
      const mensagem = antigos.length
        ? `Renomear ${antigos.map((a) => `${a} para ${renomes[a]}`).join(', ')} pelo painel (${nome})`
        : `Alterar a loja pelo painel (${nome})`;
      const shaCommit = await gravar({ shaBase: atual.shaCommit, arquivo, mensagem });
      salva = true;
      return { ...atual, arquivo, shaCommit };
    });
    if (!salva) return;
    alterado.current = false;
    toast.success(`Loja salva. ${AVISO_PUBLICACAO}`);
  };

  /* ---------- identidade ---------- */
  const salvarMarca = async ({ original, marca, imagens, apagar }: PedidoMarca) => {
    let salva = false;
    await comVersaoAtual((atual) => (mesmaMarca(atual.arquivo.marca, original) ? null : MSG_MARCA_MUDOU), async (atual) => {
      const arquivo = aplicarMarcaNoArquivo(atual.arquivo, marca);
      const shaCommit = await gravar({ shaBase: atual.shaCommit, arquivo, mensagem: `Alterar a identidade pelo painel (${nome})`, imagens, apagarImagens: apagar });
      salva = true;
      return { ...atual, arquivo, shaCommit };
    });
    if (!salva) return;
    if (imagens.length) setFotosRecentes((m) => { const novo = new Map(m); for (const i of imagens) novo.set(`banner:${i.caminho}`, `data:${tipoDaImagem(i.caminho)};base64,${i.base64}`); return novo; });
    alterado.current = false;
    toast.success(`Identidade salva. ${AVISO_PUBLICACAO}`);
  };

  const recarregar = () => {
    fecharFicha();
    void carregar();
  };

  const sino = admin ? (
    <>
      <BotaoErros abertos={erros.abertos.length} abrir={abrirErros} />
      <BotaoLojas abrir={() => abrirTelaAdmin('lojas')} />
      <Sino pendentes={cadastros.pendentes.length} abrir={abrirCadastros} />
    </>
  ) : undefined;

  const emEdicao = tela.tipo === 'ficha' && dados ? (tela.codigo ? acharPeca(dados.arquivo, tela.codigo) : null) : null;
  const bannerEmEdicao = tela.tipo === 'banner' && dados && tela.id ? dados.arquivo.banners?.find((b) => b.id === tela.id) ?? null : null;

  // Botão Ajuda: só nas lojas parceiras (o administrador é quem atende).
  const telaAtual = tela.tipo === 'ficha'
    ? (emEdicao ? `Peças › editando "${emEdicao.peca.nome}" (${emEdicao.peca.codigo})` : 'Peças › nova peça')
    : tela.tipo === 'banner'
      ? (bannerEmEdicao ? `Banners › editando "${bannerEmEdicao.titulo || 'sem título'}"` : 'Banners › novo banner')
      : ABAS.find((a) => a.valor === aba)?.nome ?? aba;
  useEffect(() => { telaAtualRef.current = telaAtual; });
  const contexto = {
    loja: dados ? completarMarca(dados.arquivo.marca).nome : LOJA,
    endereco: `${location.origin}${import.meta.env.BASE_URL}`,
    conta: conta ? `${conta.membro.nome || primeiroNome(conta.membro)}` : 'Demonstração',
    tela: telaAtual,
    aparelho: descreverAparelho(navigator.userAgent),
  };
  const ajuda = admin ? undefined : linkDeAjuda(contexto);
  const ajudaNaFalha = (problema: string) => linkDeAjuda({ ...contexto, problema });

  return (
    <Moldura
      sair={sair}
      temAlteracao={() => alterado.current}
      sino={sino}
      ajuda={ajuda}
      logo={dados ? desenhoDaLogo(completarMarca(dados.arquivo.marca), (c) => urlImagem(c) ?? '') : undefined}>
      {falhaDoDono && <AvisoDeFalha whatsapp={ajudaNaFalha('não consegui salvar no painel')} avisado={falhaDoDono.avisado} fechar={() => setFalhaDoDono(null)} />}
      {admin && ['lista', 'cadastros', 'lojas'].includes(tela.tipo) && <AlertaDeErros erros={erros} verTodos={abrirErros} />}
      {!admin && tela.tipo === 'lista' && <FaixaMensalidade mensalidade={mensalidade} loja={contexto.loja} />}
      {tela.tipo === 'erros' ? (
        <TelaErros erros={erros} voltar={fecharFicha} />
      ) : tela.tipo === 'cadastros' ? (
        <TelaCadastros cadastros={cadastros} voltar={fecharFicha} />
      ) : tela.tipo === 'lojas' ? (
        <TelaLojas voltar={fecharFicha} />
      ) : erroCarga && !dados ? (
        <main className="mx-auto max-w-md px-4 py-12 text-center">
          <p role="alert" className="text-[15px] text-suave">{erroCarga}</p>
          <Botao className="mt-5" onClick={() => void carregar()}>Tentar de novo</Botao>
          {!admin && <BotaoLink tom="contorno" className="mt-2 sm:ml-2" icone={<IconeWhats />} href={ajudaNaFalha('não consegui abrir o painel')} target="_blank" rel="noopener noreferrer">Falar no WhatsApp</BotaoLink>}
        </main>
      ) : !dados ? (
        <p role="status" className="py-16 text-center text-[15px] text-suave">Abrindo o catálogo...</p>
      ) : tela.tipo === 'lista' ? (
        <>
          <nav aria-label="Seções do painel" className="mx-auto w-full max-w-5xl px-4 pt-3 md:px-6">
            <div className="flex rounded-full bg-superficie p-1 ring-1 ring-linha md:w-fit">
              {ABAS.map((a) => (
                <button key={a.valor} type="button" onClick={() => trocarAba(a.valor)} aria-current={aba === a.valor ? 'page' : undefined} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[15px] font-semibold md:flex-none md:px-6 ${aba === a.valor ? 'bg-acento text-sobre-acento' : 'text-texto'}`}>
                  <span className="max-md:hidden">{a.icone}</span> {a.nome}
                </button>
              ))}
            </div>
          </nav>
          {aba === 'pecas' && <AvisoPedidos pendentes={cadastros.pendentes} mudar={cadastros.mudar} verTodos={abrirCadastros} />}
          {aba === 'pecas' && <Lista nome={nome} arquivo={dados.arquivo} urlFoto={urlFoto} abrir={abrir} atualizar={() => void carregar()} atualizando={atualizando} filtros={filtros} mudarFiltros={setFiltros} />}
          {aba === 'banners' && <ListaBanners arquivo={dados.arquivo} foto={urlFoto} abrir={abrirBanner} mover={mudarOrdem} />}
          {aba === 'identidade' && <IdentidadePainel key={`${dados.shaCommit}-${rodada}`} descartar={descartar} arquivo={dados.arquivo} urlImagem={urlImagem} salvar={salvarMarca} recarregar={() => void carregar()} avisarAlterado={avisarAlterado} />}
          {aba === 'loja' && <LojaPainel key={`${dados.shaCommit}-${rodada}`} descartar={descartar} arquivo={dados.arquivo} salvar={salvarLoja} recarregar={() => void carregar()} avisarAlterado={avisarAlterado} />}
        </>
      ) : tela.tipo === 'banner' ? (
        <FichaBanner
          key={`${tela.id ?? 'novo'}-${rodada}`}
          descartar={descartar}
          inicial={bannerEmEdicao}
          arquivo={dados.arquivo}
          foto={urlFoto}
          salvar={salvarBanner}
          apagar={apagarBanner}
          voltar={() => { if (!alterado.current || confirm('Sair sem salvar as alterações?')) fecharFicha(); }}
          recarregar={recarregar}
          avisarAlterado={avisarAlterado}
        />
      ) : (
        <Ficha
          key={`${tela.codigo ?? 'nova'}-${rodada}`}
          descartar={descartar}
          inicial={emEdicao}
          arquivo={dados.arquivo}
          urlFoto={tela.codigo ? urlFoto(tela.codigo) : null}
          salvar={salvar}
          apagar={apagar}
          voltar={() => { if (!alterado.current || confirm('Sair sem salvar as alterações?')) fecharFicha(); }}
          recarregar={recarregar}
          avisarAlterado={avisarAlterado}
        />
      )}
    </Moldura>
  );
}

function Moldura({ sair, temAlteracao, logo, sino, ajuda, children }: { sair?: () => void; temAlteracao?: () => boolean; logo?: DesenhoLogo; sino?: React.ReactNode; ajuda?: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-fundo text-texto">
      <header className="bg-barra text-sobre-barra">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 md:px-6">
        <span className="flex items-center gap-2.5">
          <Logo className="h-8" desenho={logo} />
          <span className="titulo text-[17px] max-[399px]:hidden">Painel</span>
        </span>
        <span className="-mr-2 flex items-center gap-1">
          <a
            href={import.meta.env.BASE_URL}
            onClick={(e) => { if (temAlteracao?.() && !confirm('Sair sem salvar as alterações?')) e.preventDefault(); }}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-medium"
          >
            <ArrowLeft size={20} /> Catálogo
          </a>
          {ajuda && (
            <a href={ajuda} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-medium">
              <Question size={20} /> Ajuda
            </a>
          )}
          {sino}
          {sair && (
            <button type="button" onClick={sair} className="inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-[15px] font-medium">
              <SignOut size={20} /> Sair
            </button>
          )}
        </span>
        </div>
      </header>
      {import.meta.env.VITE_DEMO ? (
        <p className="bg-superficie-2 px-4 py-2 text-center text-[13px] font-medium">
          Demonstração: grava só neste navegador.{' '}
          <button type="button" className="min-h-8 font-semibold underline" onClick={() => { void import('../demo').then((d) => { d.limparDemo(); location.reload(); }); }}>Recomeçar</button>
        </p>
      ) : RAMO !== 'main' && <p className="bg-superficie-2 px-4 py-2 text-center text-[13px] font-medium">Modo de teste: salva só na branch teste. O site não muda.</p>}
      {children}
    </div>
  );
}
