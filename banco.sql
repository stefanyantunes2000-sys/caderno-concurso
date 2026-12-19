-- Estrutura do banco no Supabase (migração cria_docs, já aplicada).
-- Um registro por anotação, erro ou tópico. O app lê e grava o documento inteiro.
create table public.docs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  colecao text not null check (colecao in ('prog', 'notas', 'erros')),
  id text not null check (length(id) between 1 and 80),
  dado jsonb not null check (jsonb_typeof(dado) = 'object' and octet_length(dado::text) <= 2000000),
  primary key (user_id, colecao, id)
);
alter table public.docs enable row level security;
revoke all on public.docs from anon, authenticated;
grant select, insert, update, delete on public.docs to authenticated;

create policy "ver os próprios" on public.docs for select to authenticated using ((select auth.uid()) = user_id);
create policy "criar os próprios" on public.docs for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mudar os próprios" on public.docs for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "apagar os próprios" on public.docs for delete to authenticated using ((select auth.uid()) = user_id);
