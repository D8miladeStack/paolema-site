-- PAOLEMA later release (December 2026): Health tips addresses + newsletter subscriber list.
-- Run once in Supabase → SQL Editor → New query → paste all → Run. Safe to run again.

------------------------------------------------------------------------------------------------
-- 1. Health tips live at /health-tips/… (was /updates/…). Comments and feedback accept the new
--    addresses, and existing ones move with their articles.
------------------------------------------------------------------------------------------------
do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid in ('public.comments'::regclass, 'public.article_feedback'::regclass)
      and pg_get_constraintdef(c.oid) like '%reviews|guides%'
  loop
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
end $$;

alter table public.comments
  add constraint comments_article_check check (article ~ '^/(reviews|guides|health-tips|updates)/[a-z0-9-]{1,120}$');
alter table public.article_feedback
  add constraint article_feedback_article_check check (article ~ '^/(reviews|guides|health-tips|updates)/[a-z0-9-]{1,120}$');

-- The blood pressure article moved to Explainers; every other /updates/ article is now a health tip.
update public.comments set article = '/guides/accurate-blood-pressure-readings-at-home'
  where article = '/updates/accurate-blood-pressure-readings-at-home';
update public.comments set article = '/health-tips/' || substr(article, 10) where article like '/updates/%';

-- Feedback is one row per reader per article: skip a move that would duplicate one.
update public.article_feedback f set article = '/guides/accurate-blood-pressure-readings-at-home'
  where f.article = '/updates/accurate-blood-pressure-readings-at-home'
    and not exists (select 1 from public.article_feedback g
                    where g.article = '/guides/accurate-blood-pressure-readings-at-home' and g.client_id = f.client_id);
update public.article_feedback f set article = '/health-tips/' || substr(f.article, 10)
  where f.article like '/updates/%'
    and not exists (select 1 from public.article_feedback g
                    where g.article = '/health-tips/' || substr(f.article, 10) and g.client_id = f.client_id);

------------------------------------------------------------------------------------------------
-- 2. Newsletter: your own copy of every sign-up (MailerLite sends the emails).
--    Readers can only add themselves; only the comments admin can read or delete the list.
------------------------------------------------------------------------------------------------
create table if not exists public.newsletter_subscribers (
  email      text primary key check (email = lower(email) and char_length(email) <= 254 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  article    text check (article is null or char_length(article) <= 300),
  consent    boolean not null check (consent),
  client_id  text not null check (char_length(client_id) between 8 and 64),
  created_at timestamptz not null default now()
);
create index if not exists newsletter_subscribers_client_idx on public.newsletter_subscribers (client_id, created_at);

alter table public.newsletter_subscribers enable row level security;
revoke all on public.newsletter_subscribers from anon, authenticated;
grant select, delete on public.newsletter_subscribers to authenticated;

drop policy if exists "admin reads subscribers" on public.newsletter_subscribers;
create policy "admin reads subscribers" on public.newsletter_subscribers
  for select to authenticated using (public.is_comment_admin());
drop policy if exists "admin deletes subscribers" on public.newsletter_subscribers;
create policy "admin deletes subscribers" on public.newsletter_subscribers
  for delete to authenticated using (public.is_comment_admin());

create or replace function public.newsletter_signup(p_email text, p_article text, p_consent boolean, p_client text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if coalesce(p_consent, false) is not true then
    raise exception 'Please tick the box to agree to receive emails.';
  end if;
  if char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Please enter a valid email address.';
  end if;
  if p_client is null or char_length(p_client) not between 8 and 64 then
    raise exception 'Something went wrong. Please try again.';
  end if;
  -- At most 5 sign-ups an hour from one browser.
  if (select count(*) from public.newsletter_subscribers
      where client_id = p_client and created_at > now() - interval '1 hour') >= 5 then
    return;
  end if;
  insert into public.newsletter_subscribers (email, article, consent, client_id)
  values (v_email, left(nullif(btrim(p_article), ''), 300), true, p_client)
  on conflict (email) do nothing;
end;
$$;

revoke all on function public.newsletter_signup(text, text, boolean, text) from public;
grant execute on function public.newsletter_signup(text, text, boolean, text) to anon, authenticated;

------------------------------------------------------------------------------------------------
-- 3. Check (should show three rows, all true)
------------------------------------------------------------------------------------------------
select 'health-tips comments allowed' as check, exists (
         select 1 from pg_constraint where conname = 'comments_article_check'
           and pg_get_constraintdef(oid) like '%health-tips%') as ok
union all
select 'subscriber list ready', to_regclass('public.newsletter_subscribers') is not null
union all
select 'sign-up function ready', exists (select 1 from pg_proc where proname = 'newsletter_signup');
