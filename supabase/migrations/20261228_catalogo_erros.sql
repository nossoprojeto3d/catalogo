-- Falhas que os donos das lojas encontram no painel. O dono só registra (pela função abaixo, e só
-- na própria loja); quem lê e marca como resolvido é o administrador.
create table public.catalogo_erros (
  id bigint generated always as identity primary key,
  slug text not null references public.catalogo_lojas(slug) on update cascade on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nome text not null default '',
  motivo text not null check (motivo in ('chave','sem-chave','temporario','arquivo','catalogo','github','servidor','inesperado')),
  status int not null default 0 check (status between 0 and 599),
  tela text not null default '',
  aparelho text not null default '',
  vezes int not null default 1,
  criado_em timestamptz not null default now(),
  ultimo_em timestamptz not null default now(),
  resolvido_em timestamptz,
  -- Quando o e-mail ao administrador saiu (função catalogo-erros). Um e-mail por erro aberto.
  avisado_em timestamptz
);
-- O mesmo erro repetido soma em `vezes`, em vez de encher a lista.
create unique index catalogo_erros_aberto on public.catalogo_erros (slug, user_id, motivo, status) where resolvido_em is null;
create index catalogo_erros_user on public.catalogo_erros (user_id);

alter table public.catalogo_erros enable row level security;
revoke all on public.catalogo_erros from anon, authenticated;
grant select on public.catalogo_erros to authenticated;
grant update (resolvido_em) on public.catalogo_erros to authenticated;
create policy catalogo_erros_ler on public.catalogo_erros for select to authenticated
  using ((select catalogo_privado.is_admin()));
create policy catalogo_erros_resolver on public.catalogo_erros for update to authenticated
  using ((select catalogo_privado.is_admin())) with check ((select catalogo_privado.is_admin()));

-- Devolve se o erro foi registrado.
create function public.catalogo_avisar_erro(p_loja text, p_motivo text, p_status int, p_tela text, p_aparelho text)
returns boolean language plpgsql security definer set search_path to '' as $$
declare
  eu uuid := auth.uid();
  quem text;
begin
  select m.nome into quem from public.catalogo_membros m
    join public.catalogo_lojas l on l.dono_id = m.user_id
    where m.user_id = eu and m.situacao = 'aprovado' and l.slug = p_loja;
  if not found then return false; end if;

  -- O mesmo erro ainda aberto só soma.
  update public.catalogo_erros e
    set vezes = e.vezes + 1, ultimo_em = now(), tela = left(coalesce(p_tela, ''), 160), aparelho = left(coalesce(p_aparelho, ''), 80)
    where e.slug = p_loja and e.user_id = eu and e.motivo = p_motivo and e.status = coalesce(p_status, 0) and e.resolvido_em is null;
  if found then return true; end if;

  -- Teto por loja, para ninguém encher a lista nem a caixa de e-mail.
  if (select count(*) from public.catalogo_erros e where e.slug = p_loja and e.criado_em > now() - interval '1 day') >= 20
    then return false; end if;
  insert into public.catalogo_erros (slug, user_id, nome, motivo, status, tela, aparelho)
    values (p_loja, eu, left(quem, 80), p_motivo, coalesce(p_status, 0), left(coalesce(p_tela, ''), 160), left(coalesce(p_aparelho, ''), 80))
    on conflict do nothing;
  return true;
end $$;
revoke all on function public.catalogo_avisar_erro(text, text, int, text, text) from public, anon;
grant execute on function public.catalogo_avisar_erro(text, text, int, text, text) to authenticated;
