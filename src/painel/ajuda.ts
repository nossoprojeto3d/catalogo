// Botão "Ajuda" do topo do painel (opção A de 04/12/2026): abre o WhatsApp da Nosso Projeto 3D
// com a mensagem já escrita, dizendo qual loja, quem, em que tela e em que aparelho.
// Só nas lojas parceiras: o administrador não vê. O link do WhatsApp não leva foto, então a
// mensagem pede o print.
export const WHATSAPP_ASSISTENCIA = '5562993152843';

export type Contexto = { loja: string; endereco: string; conta: string; tela: string; aparelho: string; problema?: string };

export function mensagemDeAjuda({ loja, endereco, conta, tela, aparelho, problema }: Contexto): string {
  return [
    'Olá! Preciso de ajuda com o painel do catálogo.',
    '',
    `Loja: ${loja} (${endereco.replace(/^https?:\/\//, '').replace(/\/$/, '')})`,
    `Conta: ${conta}`,
    `Tela: ${tela}`,
    `Aparelho: ${aparelho}`,
    '',
    ...(problema ? [`O que aconteceu: ${problema}`] : ['O que aconteceu:', '(escreva aqui; se puder, mande um print da tela junto)']),
  ].join('\n');
}

export const linkDeAjuda = (c: Contexto) => `https://wa.me/${WHATSAPP_ASSISTENCIA}?text=${encodeURIComponent(mensagemDeAjuda(c))}`;

// Botão da faixa de vencimento: o dono fala com a Nosso Projeto 3D para pagar.
export function linkDaMensalidade(loja: string, detalhe: string): string {
  const texto = `Olá! Quero pagar a mensalidade do catálogo da loja ${loja} (${detalhe}).`;
  return `https://wa.me/${WHATSAPP_ASSISTENCIA}?text=${encodeURIComponent(texto)}`;
}

// "iPhone, Safari" / "Android, Chrome" / "Mac, Chrome"...
export function descreverAparelho(ua: string): string {
  const sistema = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Outro';
  const navegador = /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'outro navegador';
  return `${sistema}, ${navegador}`;
}
