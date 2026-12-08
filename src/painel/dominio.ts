// Conferência do domínio próprio de uma loja (opção A de 07/12/2026): a ficha mostra, item por item,
// o que já está certo e o que falta, para o administrador configurar sozinho pelo painel.
// O DNS é consultado no DNS público do Google (dns.google, grátis, sem chave); o certificado e o
// "HTTPS obrigatório" vêm do GitHub, pela função catalogo-lojas (ação `conferir-dominio`).

export const IPS_DO_GITHUB = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
export const ALVO_DO_WWW = 'nossoprojeto3d.github.io';

export type Dns = { a: string[]; www: string | null };
// Resposta da função: estado do certificado no GitHub e se o https já é obrigatório.
export type Servidor = { certificado: string | null; httpsObrigatorio: boolean };

export type Estado = 'ok' | 'espera' | 'falta';
export type Item = { nome: string; estado: Estado; texto: string };
export type Resumo = { estado: Estado; selo: string };

type Buscar = (url: string) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

async function perguntar(buscar: Buscar, nome: string, tipo: 'A' | 'CNAME'): Promise<{ type: number; data: string }[]> {
  const r = await buscar(`https://dns.google/resolve?name=${encodeURIComponent(nome)}&type=${tipo}`);
  if (!r.ok) throw new Error('Não foi possível consultar o DNS agora. Tente de novo.');
  const dados = (await r.json()) as { Answer?: { type: number; data: string }[] };
  return dados.Answer ?? [];
}

export async function consultarDns(dominio: string, buscar: Buscar = (u) => fetch(u, { cache: 'no-store' })): Promise<Dns> {
  const [a, www] = await Promise.all([perguntar(buscar, dominio, 'A'), perguntar(buscar, `www.${dominio}`, 'CNAME')]);
  return {
    a: a.filter((r) => r.type === 1).map((r) => r.data.trim()),
    www: www.find((r) => r.type === 5)?.data.trim().replace(/\.$/, '').toLowerCase() ?? null,
  };
}

// O site responde no domínio com https (só dá certo depois que o certificado sai).
export async function siteResponde(dominio: string): Promise<boolean> {
  try {
    const r = await fetch(`https://${dominio}/catalogo.json`, { cache: 'no-store' });
    return r.ok;
  } catch {
    return false;
  }
}

const CERTIFICADO_COM_ERRO = ['errored', 'bad_authz', 'authorization_revoked', 'destroy_pending'];

export function conferirDominio(dns: Dns, servidor: Servidor | null, site: boolean): { itens: Item[]; resumo: Resumo } {
  const certos = IPS_DO_GITHUB.filter((ip) => dns.a.includes(ip));
  const sobrando = [...new Set(dns.a.filter((ip) => !IPS_DO_GITHUB.includes(ip)))];
  const aOk = certos.length === 4 && sobrando.length === 0;
  const textoA = aOk
    ? '4 de 4 apontando para o GitHub.'
    : dns.a.length === 0
      ? 'Nenhum registro A ainda. Crie os 4 (veja "Como configurar o DNS"). Se acabou de criar, espere alguns minutos.'
      : [
          certos.length < 4 ? `${certos.length} de 4 certos.` : '',
          sobrando.length ? `Apague no registro.br: ${sobrando.join(', ')}.` : '',
        ].filter(Boolean).join(' ');

  const wwwOk = dns.www === ALVO_DO_WWW;
  const textoWww = wwwOk
    ? `Aponta para ${ALVO_DO_WWW}.`
    : dns.www
      ? `Aponta para ${dns.www}. Troque para ${ALVO_DO_WWW} no registro.br.`
      : `Falta o CNAME www apontando para ${ALVO_DO_WWW}.`;

  const dnsOk = aOk && wwwOk;
  const cert = servidor?.certificado ?? null;
  let cadeado: Item;
  if (servidor && cert === 'approved' && servidor.httpsObrigatorio) cadeado = { nome: 'Cadeado (https)', estado: 'ok', texto: 'Pronto e obrigatório: quem abrir por http vai para https.' };
  else if (cert && CERTIFICADO_COM_ERRO.includes(cert)) cadeado = { nome: 'Cadeado (https)', estado: 'falta', texto: 'O GitHub não conseguiu gerar o cadeado. Acerte o DNS e toque em "Conferir de novo" para pedir outra vez.' };
  else if (!dnsOk) cadeado = { nome: 'Cadeado (https)', estado: 'espera', texto: 'Sai depois que o DNS estiver certo.' };
  else cadeado = { nome: 'Cadeado (https)', estado: 'espera', texto: 'O GitHub está gerando (até 24 horas). Liga sozinho quando sair; volte e toque em "Conferir de novo".' };

  const itens: Item[] = [
    { nome: 'Registros A', estado: aOk ? 'ok' : 'falta', texto: textoA },
    { nome: 'www', estado: wwwOk ? 'ok' : 'falta', texto: textoWww },
    { nome: 'Site no ar', estado: site ? 'ok' : dnsOk ? 'espera' : 'falta', texto: site ? 'Abre no domínio com cadeado.' : dnsOk ? 'Abre quando o cadeado sair.' : 'Ainda não abre no domínio.' },
    cadeado,
  ];
  const resumo: Resumo = itens.every((i) => i.estado === 'ok')
    ? { estado: 'ok', selo: 'Funcionando' }
    : itens.some((i) => i.estado === 'falta')
      ? { estado: 'falta', selo: dnsOk ? 'Com problema' : 'Falta o DNS' }
      : { estado: 'espera', selo: 'Quase pronto' };
  return { itens, resumo };
}
