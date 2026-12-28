-- Aviso de vencimento para o dono da loja (opção A de 28/12/2026). O dono continua sem ler a tabela
-- catalogo_cobrancas: esta função devolve só o valor e o vencimento da mensalidade da própria loja.
-- Cortesia, anotação e vencimento do domínio ficam só com o administrador.
create function public.catalogo_minha_mensalidade(p_loja text)
returns table (valor numeric, vence date) language sql stable security definer set search_path to '' as $$
  select c.valor, c.vence
  from public.catalogo_cobrancas c
  join public.catalogo_lojas l on l.slug = c.slug
  join public.catalogo_membros m on m.user_id = l.dono_id
  where c.slug = p_loja and l.dono_id = auth.uid() and m.situacao = 'aprovado'
    and not c.cortesia and c.vence is not null
$$;
revoke all on function public.catalogo_minha_mensalidade(text) from public, anon;
grant execute on function public.catalogo_minha_mensalidade(text) to authenticated;
