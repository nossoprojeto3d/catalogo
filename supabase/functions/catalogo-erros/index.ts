// E-mail para o administrador quando uma loja tem erro no painel. O painel do dono registra o erro
// (catalogo_avisar_erro) e chama esta função, que não recebe nada: ela lê do banco os erros de quem
// chamou que ainda não viraram e-mail. Envio pelo Brevo (o mesmo da Malha), com o segredo BREVO_KEY.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { montarEmail } from './email.ts';

// Remetente já verificado na conta Brevo da Malha.
const REMETENTE = { email: 'arquivos@malha.nossoprojeto3d.com.br', name: 'Painel do Catálogo' };

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  const responder = (dados: unknown, status = 200) =>
    new Response(JSON.stringify(dados), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'POST') return responder({ erro: 'metodo' }, 405);

  const banco = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: usuario } = await banco.auth.getUser(jwt);
  if (!usuario?.user) return responder({ erro: 'acesso' }, 401);

  const chave = Deno.env.get('BREVO_KEY');
  if (!chave) {
    console.error('BREVO_KEY não configurada: o erro ficou só no painel');
    return responder({ enviados: 0 });
  }

  // Marca antes de enviar: duas chamadas ao mesmo tempo não mandam o mesmo e-mail duas vezes.
  const { data: erros, error } = await banco.from('catalogo_erros')
    .update({ avisado_em: new Date().toISOString() })
    .eq('user_id', usuario.user.id).is('avisado_em', null).is('resolvido_em', null)
    .select('id, slug, motivo, status, criado_em, loja:catalogo_lojas(nome, dominio)');
  if (error) {
    console.error('leitura dos erros falhou:', error.message);
    return responder({ enviados: 0 }, 503);
  }
  if (!erros.length) return responder({ enviados: 0 });

  const { data: admins } = await banco.from('catalogo_membros').select('email').eq('admin', true).eq('situacao', 'aprovado');
  const para = (admins ?? []).map((a) => a.email);

  let enviados = 0;
  for (const e of erros) {
    let recusa = para.length ? '' : 'sem administrador';
    if (!recusa) {
      try {
        const loja = e.loja as unknown as { nome: string; dominio: string | null };
        const { subject, text } = montarEmail(e, loja);
        const r = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: { 'api-key': chave, 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender: REMETENTE, to: para.map((email) => ({ email })), subject, textContent: text }),
        });
        if (!r.ok) recusa = `${r.status} ${(await r.text()).slice(0, 300)}`;
      } catch (falha) {
        recusa = String(falha);
      }
    }
    if (!recusa) { enviados++; continue; }
    // Não saiu: solta a marca, e a próxima falha da loja tenta de novo.
    console.error('e-mail recusado:', recusa);
    await banco.from('catalogo_erros').update({ avisado_em: null }).eq('id', e.id);
  }
  return responder({ enviados });
});
