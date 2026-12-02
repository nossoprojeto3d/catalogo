# Catálogo Nosso Projeto 3D

Site publicado no GitHub Pages: https://nossoprojeto3d.com.br/catalogo/
Todo push na `main` vai pro ar pelo GitHub Action `.github/workflows/publicar.yml`: job `montar` (testes, build e envio do pacote) e job `publicar`, que tenta de novo sozinho uma vez se o GitHub não achar o pacote (falhas intermitentes de 29 e 30/11/2026). Se ainda falhar, dá pra repetir só o job `publicar`.

No ar: versão 4 (React + Vite + Tailwind v4), publicada em 05/11/2026 e aprovada como oficial em 08/11/2026 (tag `v4.0.0`).
Desenvolvimento direto na `main` (decisão do usuário em 08/11/2026; a branch `v4` foi apagada). O painel também grava na `main`: antes de mexer, `git pull --ff-only`. Push na `main` publica, então só com aprovação do usuário.

## Versões e backups

- `backup-v3-20261105`: branch com a versão 3 como estava no ar. Não apagar sem o usuário pedir. Para voltar, reverter os commits na `main` sem `push --force`, combinando antes: ela lê a planilha, então não mostra o que foi alterado no painel.
- `v4.0.0`: versão 4. `v3.0.0`: versão 3. `v2.0.0`: versão 2 (HTML único). Tags de versão são permanentes.
- `backup-oficial-AAAAMMDD`: último backup oficial. Só o mais recente fica, então não use essa tag como referência fixa.
- Voltar para a v2 não é só reverter o código: o Action publica `dist/`, que a v2 não tem. Em Settings > Pages, a origem precisa continuar "GitHub Actions" para o site funcionar.

## Rodar local

- `npm install` uma vez; depois `npm run dev` (abre em `http://localhost:5173/catalogo/` e na rede local, pra testar no celular).
- `npm run dev:demo`: demonstração local, sem GitHub. O painel abre sem login e grava só no navegador (`src/demo.ts`, chaves `np3d_demo_*` no localStorage); o site do mesmo endereço lê essas gravações. "Recomeçar" na faixa do painel volta ao arquivo real. Fora desse comando o código da demo não entra no build.
- `npm test`: regras de preço, mensagem do WhatsApp, painel e arquivo do catálogo (vitest, com amostras reais em `src/lib/__amostras__/`). Roda também no Action: se `catalogo.json` ficar inválido, o site não é publicado e continua na versão anterior.
- `npm run build` gera `dist/`; `npm run preview` serve o build.

## Arquivos

- `src/lib/config.ts`: só o que não muda pelo painel (quantidade máxima e tamanho do lote).
- `src/lib/loja.ts`: tipos e regras dos banners e da loja (`banners` e `loja` em `catalogo.json`). `definirLoja` vale ao carregar o catálogo; `loja()`, `quantidadesCombo()`, `descontoDoCombo()` e `ehCategoriaDeBrindes()` substituem as antigas constantes. Arquivo sem `loja` usa `LOJA_PADRAO` (os valores de antes). `tonsDoFundo` escolhe a cor do texto do aviso de promoção pelo fundo.
- `src/lib/catalogo.ts`: leitura de `catalogo.json`, montagem das categorias, combos, ordenação, queridinhos, busca. O leitor de CSV continua aqui para a importação e os testes.
- `src/painel/`: `Portao` (login Google e espera de aprovação, antes do painel), `nuvem.ts` (cliente Supabase), `Cadastros` (sino, aviso e tela de aprovação), `Painel` (abas Peças, Banners, Loja e Identidade, telas e salvamento), `IdentidadePainel` + `identidade.ts` (regras, testadas em `identidade.test.ts`), `BannersPainel` (lista com ordem e ficha do banner), `LojaPainel`, `banners.ts` (regras, testadas em `painel.test.ts`), `estilos.ts` (classes dos campos), `Lista`, `Ficha`, `github.ts` (leitura e gravação pela função do Supabase), `foto.ts` (foto em 1200×900 no aparelho), `promptFoto.ts` (texto do botão Copiar prompt), `pecas.ts` (regras, testadas em `painel.test.ts`).
- `src/lib/whatsapp.ts`: texto das mensagens. O formato foi aprovado pelo usuário em 08/10/2026; não mudar sem pedir. As adições são a linha de combo (`Combo de 10 = R$ 129`), só em combos, e a versão entre parênteses depois do nome (`*1. Letreiro Feliz Natal (20 cm)* (NAT-10)`), aprovada em 08/11/2026.
- `src/lib/preco.ts` (combo em valor inteiro, unidade com centavos), `cores.ts`, `fotos.ts`, `medicao.ts` e `efeitos.ts` (foto voando até a sacola).
- `src/hooks/`: `useRota` (rotas por hash: `#inicio`, `#produtos`, `#categoria/<nome>`, `#brindes`, `#produto/<CODIGO>`) e `useTela` (consultas de tela e movimento reduzido).
- `src/store/`: lista de pedido (zustand, chave `np3d_lista` no localStorage, compatível com a v2) e estado da interface.
- `src/components/`: `Paginas` (início, produtos e brindes), `Banners` (carrossel com os banners do catálogo que estão no ar; no celular as bolinhas ficam abaixo do banner) e `ArteBanner` (o banner montado por código a partir dos parâmetros, com medidas em container query `@3xl`/`@5xl`, para a prévia do painel ficar igual ao site), `Navegacao` (no celular, topo e barra de baixo), `Menu` (gaveta de categorias), `Escolhas` (cor, quantidade e combos), `CompraRapida` (painel do botão de sacola no card, quando há cor para escolher), `ListaPedido` (sacola). `TelaProduto` é tela cheia no celular (entra da direita, com "Voltar") e modal de duas colunas no computador. Garantia e cuidados ficam numa gaveta aberta por um único link, para a tela não precisar rolar.
- `scripts/`: `recolorir-logo.mjs` (logo dourada original -> limão), `vetorizar-logo.mjs` (logo -> `public/logo.svg`), `importar-planilha.mjs` (uso único, já feito: rodar de novo apaga o que foi feito no painel), `plugin-fotos.ts` (lista de fotos no build), `plugin-compartilhar.ts` (página `p/<codigo>/` de cada foto, com a prévia do link: o robô do WhatsApp não enxerga o `#`. Nome lido de `catalogo.json` no build; para testar num link temporário, `URL_DO_SITE=https://.../catalogo/ npm run build`), `padronizar-fotos.mjs` (leva foto fora do padrão a 1200×900 sem cortar o produto), `molde-foto.mjs` (gera o molde em `docs/`).
- `public/`: `catalogo.json` (produtos), `imagens/`, `logo.png` (limão), `logo.svg`, `og-image.jpg` (imagem do link compartilhado), ícones e `medicao.js`.
- `medicao.js`: Google Analytics 4 com aviso de cookies. É o mesmo arquivo em todos os projetos do domínio; se mudar aqui, avisar que precisa copiar pros outros. As cores do aviso são trocadas só pelo CSS do catálogo (`src/styles.css`), que também esconde o botão flutuante do WhatsApp no celular enquanto o aviso está aberto.

## Como os dados chegam

- Produtos ficam em `public/catalogo.json`, lido pelo site a cada visita e editado pelo painel. Categoria vazia não aparece no site. A planilha não é mais usada desde 05/11/2026.
- Painel em `/catalogo/painel/` (`src/painel/`), aberto pelo link "Área da loja" no rodapé, página à parte, sem Analytics. Grava direto no GitHub, num commit só, com a chave do aparelho; o Action publica em 1 a 2 minutos. Só o site oficial grava na `main`; em qualquer outro endereço grava na branch `teste` (não publica), com aviso de modo de teste.
- Acesso: só o login com Google e a aprovação do administrador (`Portao.tsx`, `nuvem.ts`, `Cadastros.tsx`, layout B + aviso da C escolhidos em 29/11/2026). Não existe mais senha do painel nem chave por aparelho. A chave do GitHub (Contents: Read and write, só neste repositório) fica só no segredo da função do Supabase; nunca entra no código nem no chat.
- Login e aprovação no Supabase, no projeto compartilhado com o financeiro e o Achadinhos (`sruvkpqzpjqeqkesqffq`): tabela `catalogo_membros` (situação `pendente`/`aprovado`/`recusado`, `admin`), funções `catalogo_pedir_acesso()` (primeira entrada cria o pedido pendente) e `catalogo_decidir(alvo, nova)` (só o admin), e `catalogo_privado.is_admin()`/`is_aprovado()`. Ninguém grava na tabela direto. Sessão no navegador em `np3d_catalogo_sessao`. Não crie gatilho em `auth.users` para o catálogo: os usuários são compartilhados com os outros apps.
- Gravação: o painel não tem chave do GitHub. Lê e grava pela Edge Function `catalogo-github` (código em `supabase/functions/catalogo-github/`, publicada com verify_jwt desligado porque confere a sessão por conta própria), que guarda a chave no segredo `GITHUB_TOKEN` (validade de 1 ano), confere a cada chamada se a conta está aprovada e só repassa as chamadas que `src/painel/github.ts` usa. A demonstração (`VITE_DEMO`) continua chamando o endereço do GitHub, que `src/demo.ts` intercepta.
- Cadastro de contas novas: ligado no Supabase, mas o hook "Before User Created" (`public.auth_hook_somente_google`) só aceita contas do Google; cadastro por e-mail é recusado (vale para o financeiro e o Achadinhos também). Cliente OAuth no Google Cloud, projeto "Catalogo Login" (`catalogo-login-516218`). Redirect URLs liberadas: o painel publicado e `http://localhost:5173/catalogo/painel/`. O Site URL é do financeiro: não mexa.
- **Várias lojas (29/11/2026).** Cada loja vendida tem um único Gmail dono e não vê nenhuma outra; a Nosso Projeto 3D é o único administrador e vê todas. O código é um só (este repositório). Cada loja tem um repositório de dados `nossoprojeto3d/<slug>`, gerado do modelo `nossoprojeto3d/catalogo-modelo` (só `public/`: catálogo, imagens, marca). A rotina `publicar.yml` desse repositório baixa este código, troca o `public/` pelo da loja e monta com `BASE=/<slug>/ VITE_LOJA=<slug>`. O site fica em `nossoprojeto3d.com.br/<slug>/`, com o painel em `/<slug>/painel/`. A loja original continua sendo `catalogo` (este repositório, sem `VITE_LOJA`).
  - Banco: a tabela `catalogo_lojas` tem slug, nome, repo, `dono_email` e `dono_id`, com a linha `catalogo` já cadastrada. `catalogo_entrar(loja)` substitui a antiga `catalogo_pedir_acesso`: devolve `{ membro, pode }` e aprova sozinho o dono pelo e-mail cadastrado. `catalogo_privado.pode_editar(loja, quem)` confere o acesso.
  - Funções: `catalogo-github` recebe `loja` e grava só no repo dessa loja, se quem chama é o dono ou o admin. `catalogo-lojas` (só o admin) cria a loja: gera o repo, liga o Pages, grava nome e WhatsApp e cadastra o Gmail do dono.
  - A chave `GITHUB_TOKEN` precisa acessar todos os repositórios, com Administration, Contents e Pages em leitura e escrita.
  - Tela Lojas (`Lojas.tsx`, opção A de 29/11/2026): só o admin vê, pelo ícone de prédio no topo. Mostra a lista com Ver site e Painel, e o botão Nova loja abre a ficha (nome, endereço, Gmail, WhatsApp, Instagram). Ao criar, aparece a mensagem com os links para mandar ao dono pelo WhatsApp ou copiar.
  - Loja nova não herda nada da Nosso Projeto: WhatsApp e Instagram vazios ficam vazios (o Instagram some do rodapé), o "Antes de pedir" vem de `loja.antesDePedir` (sem o campo vale o texto da NP3D, `ANTES_DE_PEDIR_PADRAO`; editado no fim da aba Loja, opção A de 29/11/2026) e a descrição do link não fala de 3D. O modelo traz exemplos em todos os campos (produto e brinde EX-01/EX-02 com foto neutra, banner, textos) e o painel abre na Identidade enquanto logo e cores forem as do modelo (`marcaDoModelo`).
  - Aviso do dono (`AvisoDono.tsx`, opção B de 29/11/2026): faixa no topo do site, uma vez, só no aparelho com sessão do painel salva; "Ir para lá" rola até "Área da loja" no rodapé e destaca o link.
  - Build: `scripts/plugin-loja.ts` troca o nome, o endereço e o WhatsApp no HTML pelo da loja que está sendo montada.
  - Atualização das lojas: a rotina de cada loja confere de hora em hora se o código desta `main` mudou (compara com `versao-codigo.txt` publicado no site da loja) e só remonta se mudou. Mudança no código chega às lojas em até 1 hora, sem chave extra.
  - Medição: só a Nosso Projeto usa o `medicao.js` (Google Analytics e aviso de cookies). O build das outras lojas tira o script.
  - Google: o app "Painel do Catálogo" está **em produção** desde 29/11/2026 (qualquer conta Google entra; só nome, e-mail e foto). Política de privacidade em https://nossoprojeto3d.com.br/privacidade/ (repositório do site principal); se mudar o que coletamos, atualize lá. Sem logo no app de propósito: logo obriga a verificação do Google.
  - Ficha da loja (opção B de 29/11/2026, tocar na loja na tela Lojas): links, domínio próprio, bloqueio e "Zona de perigo" (apagar, digitando o endereço). A loja `catalogo` só mostra os links.
  - Cobrança (opção A de 29/11/2026, cartão na ficha + selo na lista): valor e próximo vencimento da mensalidade, cortesia (loja de presente, sem mensalidade), vencimento do domínio e anotação, tudo opcional. Fica na tabela `catalogo_cobrancas` (só o admin lê e grava; o dono da loja nunca vê). Avisos em `src/painel/cobranca.ts`: mensalidade 7 dias antes, domínio 30 dias antes, atrasada em vermelho; "Paga" leva o vencimento para o mesmo dia do mês seguinte. Nada é automático: sem notificação e sem bloqueio sozinho.
  - Layout no computador (opção B de 29/11/2026): lista à esquerda e ficha (ou Nova loja) à direita; no celular, uma coisa por vez.
  - Bloqueio (falta de pagamento): a função grava `bloqueio: { ativo: true }` no catalogo.json da loja e `bloqueada` em `catalogo_lojas`. O build publica o catalogo.json vazio (`arquivoDeLojaBloqueada`, sem produtos nem páginas de compartilhar) e o site mostra só a marca e "Catálogo indisponível no momento" (`Indisponivel.tsx`, opção A). O dono não entra no painel (`pode_editar` e a função `catalogo-github` recusam); o administrador entra. Desbloquear devolve tudo, porque os dados ficam no repositório.
  - Apagar: a função apaga o repositório (o site sai do ar), a linha em `catalogo_lojas` e o membro dono (nunca um admin).
  - Domínio próprio (opcional, pago pelo dono): na ficha, "Salvar domínio" avisa o GitHub Pages (`cname`) e grava `dominio` no catalogo.json; a rotina da loja então monta com `BASE=/` e `URL_DO_SITE=https://<dominio>/`, e o GitHub leva o endereço antigo para o domínio. DNS no registro.br: 4 registros A (185.199.108.153, .109, .110, .111) e CNAME `www` → `nossoprojeto3d.github.io`. Depois, adicione `https://<dominio>` em "Origens JavaScript autorizadas" do cliente OAuth no Google Cloud, senão o login do painel não abre ali. O painel grava na `main` em qualquer site publicado e na `teste` só em máquina local (`src/painel/local.ts`).
  - Login: botão oficial do Google (Google Identity Services, `BotaoDoGoogle` em `Portao.tsx`, `signInWithIdToken` com nonce), que mostra o endereço do site em vez do Supabase. Origens liberadas no cliente OAuth: `https://nossoprojeto3d.com.br`, `http://localhost:5173` e `http://localhost`. Se o script do Google não carregar, cai no login antigo por redirecionamento.
  - Suporte: o admin (conta da Nosso Projeto) abre o painel de qualquer loja em `nossoprojeto3d.com.br/<slug>/painel/` (botão Painel na ficha), mesmo bloqueada, e edita tudo; o commit sai com o nome dele. Loja com domínio próprio pede login de novo lá (outra origem) e só funciona depois de liberar o domínio em "Origens JavaScript autorizadas" do Google Cloud.
  - Primeira loja de cliente (marcada para 01/12/2026): ainda não rodaram de verdade o primeiro "Salvar"/"Paga" da Cobrança, a conferência de hora em hora das lojas e o domínio próprio de ponta a ponta. Acompanhar e corrigir se precisar.
  - Ainda falta (não impede vender): nada obrigatório; ideias: aviso de vencimento antes de bloquear.
- O administrador vê um sino com o número de pedidos no topo do painel (também antes de destrancar a chave) e um aviso no topo da aba Peças; a tela Cadastros tem Pendentes, Aprovados e Recusados. `npm run dev:demo` pula o login.
- Barra de salvar (peça, banner, Loja, Identidade): "Descartar" aparece ao lado de "Salvar no site" quando há alteração (opção A de 30/11/2026, `BotoesSalvar.tsx`) e volta ao último salvo na hora, recriando a tela (o Painel muda a `key` com `rodada`).
- Se duas pessoas salvam peças diferentes, as duas alterações ficam. Se for a mesma peça, o painel avisa e não grava por cima.
- Tela do painel (opção escolhida pelo usuário em 05/11/2026): saudação, resumo clicável (peças, esgotadas, sem foto, queridinhos), Nova peça, busca, pílulas de categoria e etiquetas na lista. A ficha é em blocos, com prévia ao vivo do card; no computador, duas colunas. Mudança de layout aqui também passa pelos 3 rascunhos.
- Pedido pelo WhatsApp. Não tem carrinho, pagamento nem cadastro.
- Não há promoção no site (decisão do usuário): sem preço riscado nem selo de desconto. Exceção (08/11/2026): avisos de promoção no topo de uma categoria (`AvisoPromocao` em `Paginas.tsx`; o primeiro é o "Kit de Natal": 3 peças de Natal = 10%), editados só pelo código, em `loja.avisos` do `catalogo.json` (não aparecem no painel: o usuário vende essa alteração à parte, 25/11/2026). É só aviso; o desconto é calculado pelo WhatsApp, não na sacola. Queridinho é um interruptor no painel; `maisVendido` 999 marca a peça sem posição definida, e o início mostra só as 8 primeiras.
- A categoria `Brindes` alimenta a página "Brindes para seus clientes" e fica fora das categorias comuns. `Personalizados` é venda comum, sem combo. Banner cujo destino está vazio (categoria sem peças) some sozinho do carrossel e volta quando houver peças.
- Combos (hoje 10, 30 e 50, até 3, editados no painel em Loja) só existem nas categorias de brindes (`loja.categoriasBrindes`). Nas outras, a quantidade é só quantidade, com centavos e sem "Combo" na mensagem.
- Desconto dos combos (`loja.combos`): 10 un. 5%, 30 un. 10%, 50 un. 15%, mostrado como "de R$ 500 por R$ 425". Nos brindes, de 1 a 9 unidades vale o preço normal, sem desconto; acima disso, fora dos combos, é a combinar.
- Preço fechado do combo (campo opcional no painel, `combos` no arquivo) manda sobre o desconto naquela quantidade exata.
- Termos: "Para você ou para presentear" e "Brindes para seus clientes", sem "lembrancinhas" nem "evento" no texto visível.
- Produto com cores exige escolher a cor antes de pedir ou pôr na lista.
- Versões (`versoes: [{ nome, preco }]`, opcional): o mesmo anúncio em tamanhos que só mudam o preço; foto, cores e descrição são as mesmas. Com versões, `preco` guarda o menor (card e busca mostram "a partir de") e o cliente precisa escolher a versão (pílulas acima da cor). `naVersao` troca o preço, então as regras de preço e combo não mudam. Na sacola, outra versão é outro item; versão que some do produto tira o item. No painel, bloco "Versões" (linhas nome + preço); com versões, o campo Preço some.
- Item da sacola que esgota ou sai do catálogo é removido com aviso.

## Editado pelo painel (25/11/2026)

O usuário quer que tudo o que aparece no site mude pelo painel, sem mexer em código. Não volte a deixar texto, número ou banner fixo no código: o que for novo e editável entra em `catalogo.json` (`loja` ou `banners`) com padrão em `LOJA_PADRAO`.

- **Banners** (aba Banners): montados por código (`ArteBanner`), sem imagem enviada (decisão de 26/11/2026: imagens não ficavam iguais à produção). Cada banner tem `modelo` (`arco` = Natal, `cartao` = Fé, `dupla` = Criançada, com 1, 1 e 2 fotos), `titulo`, `texto` (frase, só no computador), `botao`, `destino`, `ativo`, `fundo` (cor; texto e botão saem sozinhos em `tonsDoBanner`), `fotos` (códigos de peças do catálogo) e os enfeites `varal` e `estrelas` (desde 29/11/2026 fora do painel: banner novo nasce sem eles; o banner de Natal da Nosso Projeto continua com os dois até o usuário trocar). `completarBanner` preenche dados antigos. A ficha (layout B, 26/11/2026) tem os campos à esquerda e a prévia fixa à direita (Computador | Celular). Os 3 banners atuais reproduzem os que estavam fixos no código (comparação pixel a pixel com a produção em 1440 e 375 px: iguais).
- **Medidas do banner**: 420 px de altura no computador e 232 px abaixo de 768 px (`ALTURA_BANNER` e `alturaDoBanner`). A demonstração salva antes dos banners por parâmetros volta aos banners do arquivo (`atualizarDemo`).
- **Loja** (aba Loja): WhatsApp, Instagram, textos dos dois cartões do início, as duas linhas do rodapé, a categoria de brindes (um select, uma categoria só) e os combos (quantidade e desconto).
- **Identidade** (aba Identidade, layout A de 26/11/2026: campos à esquerda, prévia de um site falso à direita): nome da loja (topo, rodapé e título da aba), logo (SVG ou PNG; "Pintar na cor do texto da barra" = máscara, ou "Usar as cores originais") e duas cores (barra e destaque). Fica na chave `marca` do `catalogo.json`, com padrão em `MARCA_PADRAO` (`src/lib/marca.ts`). Os outros tons saem dessas duas (`variaveisDaMarca`: texto por cima preto ou branco, `acento-escuro` com contraste 4,5 no fundo); com as cores padrão os valores são idênticos aos do `styles.css` (teste confere). `aplicarMarca` grava as variáveis no `<html>`, troca `theme-color`, título e ícones, e lembra a marca no navegador (`np3d_marca`) para não piscar na próxima visita. O painel gera os ícones (180 e 64 px) no aparelho quando logo, modo ou cor da barra mudam. Arquivos em `public/marca/` com nome novo a cada envio; a logo e os ícones originais (`logo.svg`, `favicon.png`, `apple-touch-icon.png`) nunca são apagados. SVG com código dentro é recusado.
- A prévia de link do WhatsApp (título e `og-image.jpg` no `index.html`) **não** muda pela Identidade: é arquivo fixo do build. Os banners usam a cor de destaque da Identidade no título, botão e enfeites.
- Fora do painel de propósito: os avisos de promoção (o usuário vende essa mudança separada, feita pelo código).
- Fixos ainda: os passos de "Como pedir" e de "Brindes para seus clientes" (só o número dos combos vem da loja), as mensagens do WhatsApp (formato aprovado) e o visual.

## Visual

- As cores da barra e do destaque podem vir da Identidade (variáveis no `<html>` sobrescrevem o `@theme`). Não escreva cor fixa da marca em componente: use as classes (`bg-barra`, `bg-acento`, `text-acento-escuro`...).
- Tema claro: tokens em `src/styles.css` (`fundo`, `superficie`, `superficie-2`, `linha`, `texto`, `suave`, `acento` limão #C6F432). Topo, barra de baixo e rodapé são limão (`barra`). Texto sobre o limão é sempre `text-sobre-acento`; limão não vira texto em fundo claro (use `acento-escuro`).
- O usuário testou barras brancas e tema preto em 05/11/2026 e preferiu o limão. Não mudar sem pedir.
- Fontes: Archivo expandida e pesada nos títulos (classe `.titulo`), Instrument Sans no texto.
- Botões em pílula. Ícones: Phosphor.
- Assinatura da marca: listras de camadas de impressão (`Camadas`, classe `.camadas`) no canto do rodapé e do aviso de promoção, sempre discretas. Nos banners também aparecem no canto.
- Botão flutuante do WhatsApp discreto, tipo vidro: o usuário não quer que ele chame atenção.
- Sem travessão (—) em texto visível.
- O card em 2 colunas no celular (~375px) é onde os bugs de layout costumam aparecer.

## Imagens

- Fotos em `public/imagens/<CODIGO>.jpg`, com o código da peça em maiúsculo (`KID-01.jpg`). O caminho normal é o painel: o usuário usa Baixar foto e Copiar prompt, trata a imagem numa IA e sobe pela galeria. Não há botão de câmera, porque a foto chega tratada. O painel gera o código, o arquivo e o commit.
- 1200×900 (4:3), JPEG, média ~120KB, nunca acima de 400KB. Produto inteiro dentro da faixa central de 675px (zona segura): o card recorta em quadrado (1:1), mostrando os 900px centrais. Padrão completo, molde e prompt pra IA de imagens em `docs/padrao-fotos.md`.
- A tela do produto mostra a foto sempre inteira (`FotoProduto inteira`), com a própria foto desfocada preenchendo a sobra. Hoje KID-06, 08, 12 e 14 estão fora do 1200×900 e precisam de foto nova, porque o `padronizar-fotos.mjs` deixa borrão visível nelas. KID-22 e HP-06 não têm foto.
- A página acha a foto pelo código (lista gerada no build), então foto nova só aparece depois da publicação de 1 a 2 minutos. No `npm run dev`, reinicie o servidor. O campo `foto` do arquivo fica vazio.
- O painel recomprime a foto ao salvar; se o usuário notar perda de qualidade, enviar o arquivo original quando já estiver em 1200×900.
- Fotos cortadas no card, a refazer aos poucos: CEL-05, HP-01 a 04, KID-07, 09, 11, 15, 16, 19, 20, 21, ORG-03, 06, 07, SEN-02, 03, 05.
- Mensagens de commit, quando a foto for pelo Git: `Adicionar foto de KID-06`, `Adicionar fotos de KID-07 a 21 e KID-23`, `Atualizar fotos de DEC-01 a 03`.

## Roteiro de teste

Usado pelo `/conferir-site`, no celular e no desktop (`npm run build && npm run preview`):

1. Início: banners trocam e levam à página certa (banner com categoria vazia não aparece); "Para você ou para presentear" e "Brindes para seus clientes" abrem e têm "Voltar". Produtos carregam sem a tela "Estamos ajustando o catálogo". Sem erros no console.
2. Trocar 3 categorias: no computador pelo menu "Categorias" e pelas pílulas; no celular pelo botão "Categoria" da página de produtos e pela barra de baixo, que abrem a mesma gaveta.
3. Rolagem infinita: rolar até o fim de "Kids" (6 em 6), trocar de categoria e rolar de novo.
4. Cards em 2 colunas sem vazar. Esgotados por último, com "Avise-me quando voltar" na tela do produto.
5. Nenhuma foto quebrada. "Foto em breve" só para quem não tem foto; liste esses códigos.
6. Tela do produto: num produto com `Cores`, "Pedir" sem cor pede a cor; escolher cor e quantidade e conferir o valor no botão e a mensagem. Nas peças de brindes, conferir "1 unidade" no preço normal, os combos de 10, 30 e 50 em valor inteiro com "de/por" e "Outra quantidade"; nas outras, sem botões de combo. No computador, duas colunas, com "Sacola" e "Pedir" sempre visíveis.
7. Card: botão de sacola adiciona direto com a foto voando, sem parte transparente; com `Cores`, abre a compra rápida.
8. Sacola: adicionar 2 produtos, conferir contador, mudar quantidade, total, mensagem de "Enviar pedido no WhatsApp" e "Limpar sacola" (dois toques).
9. WhatsApp: conferir o `href` (`wa.me/5562993152843?text=...`) sem clicar.
10. Link compartilhado `#produto/<CODIGO>` abre o produto; o "voltar" do celular fecha a tela.
11. Aviso de cookies: no celular, o botão flutuante do WhatsApp fica escondido até a resposta e volta depois dela.
12. Painel: abas Peças, Banners e Loja. Em Banners, criar um banner escolhendo modelo, cor e fotos das peças, conferir as prévias de celular e computador, mudar a ordem, pausar e apagar; em Loja, salvar um combo e conferir no site. "Área da loja" no rodapé abre `/catalogo/painel/`. No site oficial, sem chave real, conferir só a tela de configuração: salvar de verdade grava na `main` e publica. Para testar o resto, usar a prévia local (grava na branch `teste`) ou simular a API do GitHub no navegador.
