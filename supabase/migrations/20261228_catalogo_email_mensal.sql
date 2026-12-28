-- Teste mensal do e-mail de erro. O Brevo desativa a chave depois de 90 dias sem uso; se as lojas
-- passarem meses sem erro, o e-mail pararia sem ninguém ver. Uma vez por mês o pg_cron chama a
-- função catalogo-erros com {"teste": true}, que manda um e-mail de teste ao administrador.
-- A trava fica no banco: no máximo um teste a cada 20 dias, mesmo que alguém de fora chame a função.
create table public.catalogo_email_teste (
  id int primary key default 1 check (id = 1),
  ultimo_em timestamptz not null default '-infinity'
);
insert into public.catalogo_email_teste default values;
alter table public.catalogo_email_teste enable row level security;
revoke all on public.catalogo_email_teste from anon, authenticated;

select cron.schedule('catalogo-email-mensal', '0 13 1 * *', $$
  select net.http_post(
    url := 'https://sruvkpqzpjqeqkesqffq.supabase.co/functions/v1/catalogo-erros',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := '{"teste": true}'::jsonb
  )
$$);
