-- PAOLEMA comments and questions
-- Run once in Supabase → SQL Editor → New query → paste → Run.
-- Safe to run again: it only creates what is missing and replaces the functions.
--
-- Design
--   * Readers never write to tables directly. They call post_comment() and report_comment(), which validate input,
--     rate-limit, auto-hold suspicious messages and auto-hide comments after 3 reports.
--   * Readers can only read published comments, and never see email addresses or reports.
--   * Only users listed in public.comment_admins (you) can read everything, edit, hide, restore and delete.

-- ---------------------------------------------------------------- tables

create table if not exists public.comments (
  id            uuid primary key default gen_random_uuid(),
  article       text not null check (article ~ '^/(reviews|guides|health-tips|updates)/[a-z0-9-]{1,120}$'),
  parent_id     uuid references public.comments (id) on delete cascade,
  reply_to_name text check (char_length(reply_to_name) <= 60),
  kind          text not null default 'comment' check (kind in ('comment', 'question')),
  name          text not null check (char_length(btrim(name)) between 1 and 60),
  body          text not null check (char_length(btrim(body)) between 2 and 2000),
  status        text not null default 'published' check (status in ('published', 'held', 'hidden')),
  held_reason   text,
  is_team       boolean not null default false,
  report_count  integer not null default 0,
  created_at    timestamptz not null default now(),
  edited_at     timestamptz
);
create index if not exists comments_article_idx on public.comments (article, status, created_at);
create index if not exists comments_parent_idx on public.comments (parent_id);

-- Private details kept apart from comments so readers can never see them.
create table if not exists public.comment_private (
  comment_id uuid primary key references public.comments (id) on delete cascade,
  email      text check (email is null or char_length(email) <= 200),
  client_id  text not null check (char_length(client_id) between 8 and 64)
);
create index if not exists comment_private_client_idx on public.comment_private (client_id);

create table if not exists public.comment_reports (
  id         uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments (id) on delete cascade,
  reason     text not null check (reason in ('abuse', 'cursing', 'spam', 'medical-advice', 'personal-info', 'other')),
  client_id  text not null check (char_length(client_id) between 8 and 64),
  created_at timestamptz not null default now(),
  unique (comment_id, client_id)
);

create table if not exists public.blocked_words (
  word text primary key check (word = lower(btrim(word)) and char_length(word) between 2 and 40)
);

create table if not exists public.comment_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- ---------------------------------------------------------------- helpers

create or replace function public.is_comment_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.comment_admins where user_id = auth.uid());
$$;

-- Why a message should wait for review, or null if it can publish straight away.
create or replace function public.comment_hold_reason(p_text text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  t text := lower(p_text);
  w text;
begin
  if t ~ '(https?://|www\.|\m[a-z0-9-]+\.(com|net|org|ng|co|io|info|biz|shop|store|xyz|me)\M)' then return 'Contains a link'; end if;
  if t ~ '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}' then return 'Contains an email address'; end if;
  if t ~ '(\+?\d[\d\s().-]{8,}\d)' then return 'Contains a phone number'; end if;
  for w in select word from public.blocked_words loop
    if t ~ ('\m' || regexp_replace(w, '([.*+?^${}()|\[\]\\])', '\\\1', 'g') || '\M') then
      return 'Contains a blocked word';
    end if;
  end loop;
  return null;
end;
$$;

-- ---------------------------------------------------------------- reader actions

create or replace function public.post_comment(
  p_article text,
  p_parent  uuid,
  p_kind    text,
  p_name    text,
  p_body    text,
  p_email   text,
  p_client  text
) returns table (id uuid, status text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  v_parent   public.comments%rowtype;
  v_parentid uuid := null;
  v_replyto  text := null;
  v_reason   text;
  v_status   text;
  v_id       uuid;
begin
  if p_client is null or char_length(p_client) not between 8 and 64 then
    raise exception 'Invalid request';
  end if;

  -- Rate limit: at most 5 posts per browser every 10 minutes.
  if (select count(*) from public.comment_private cp join public.comments c on c.id = cp.comment_id
      where cp.client_id = p_client and c.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'You are posting too quickly. Please wait a few minutes.';
  end if;

  -- Replies are one level deep, like YouTube: a reply to a reply attaches to the top comment with @Name.
  if p_parent is not null then
    select * into v_parent from public.comments c where c.id = p_parent and c.status = 'published';
    if not found then raise exception 'That comment is no longer available.'; end if;
    if v_parent.article <> p_article then raise exception 'Invalid request'; end if;
    if v_parent.parent_id is null then
      v_parentid := v_parent.id;
    else
      v_parentid := v_parent.parent_id;
      v_replyto := v_parent.name;
    end if;
  end if;

  v_reason := public.comment_hold_reason(coalesce(p_name, '') || ' ' || coalesce(p_body, ''));
  v_status := case when v_reason is null then 'published' else 'held' end;

  insert into public.comments (article, parent_id, reply_to_name, kind, name, body, status, held_reason)
  values (
    p_article, v_parentid, v_replyto,
    case when v_parentid is null and p_kind = 'question' then 'question' else 'comment' end,
    btrim(p_name), btrim(p_body), v_status, v_reason
  )
  returning comments.id into v_id;

  insert into public.comment_private (comment_id, email, client_id)
  values (v_id, nullif(btrim(lower(p_email)), ''), p_client);

  return query select v_id, v_status;
end;
$$;

create or replace function public.report_comment(p_comment uuid, p_reason text, p_client text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_count integer;
begin
  if p_client is null or char_length(p_client) not between 8 and 64 then raise exception 'Invalid request'; end if;
  if not exists (select 1 from public.comments where id = p_comment and status = 'published') then return; end if;

  insert into public.comment_reports (comment_id, reason, client_id)
  values (p_comment, p_reason, p_client)
  on conflict (comment_id, client_id) do nothing;

  select count(*) into v_count from public.comment_reports where comment_id = p_comment;
  update public.comments
     set report_count = v_count,
         status = case when v_count >= 3 then 'hidden' else status end,
         held_reason = case when v_count >= 3 then 'Hidden after reader reports' else held_reason end
   where id = p_comment;
end;
$$;

-- ---------------------------------------------------------------- permissions

alter table public.comments        enable row level security;
alter table public.comment_private enable row level security;
alter table public.comment_reports enable row level security;
alter table public.blocked_words   enable row level security;
alter table public.comment_admins  enable row level security;

drop policy if exists "public reads published" on public.comments;
create policy "public reads published" on public.comments for select to anon, authenticated using (status = 'published');

drop policy if exists "admin all comments" on public.comments;
create policy "admin all comments" on public.comments for all to authenticated
  using (public.is_comment_admin()) with check (public.is_comment_admin());

drop policy if exists "admin private" on public.comment_private;
create policy "admin private" on public.comment_private for all to authenticated
  using (public.is_comment_admin()) with check (public.is_comment_admin());

drop policy if exists "admin reports" on public.comment_reports;
create policy "admin reports" on public.comment_reports for all to authenticated
  using (public.is_comment_admin()) with check (public.is_comment_admin());

drop policy if exists "admin words" on public.blocked_words;
create policy "admin words" on public.blocked_words for all to authenticated
  using (public.is_comment_admin()) with check (public.is_comment_admin());

drop policy if exists "admin sees admins" on public.comment_admins;
create policy "admin sees admins" on public.comment_admins for select to authenticated using (user_id = auth.uid());

-- Readers may only use the two functions and read published comments.
revoke all on public.comments, public.comment_private, public.comment_reports, public.blocked_words, public.comment_admins from anon;
grant select on public.comments to anon;
grant select, insert, update, delete on public.comments, public.comment_private, public.comment_reports, public.blocked_words to authenticated;
grant select on public.comment_admins to authenticated;

revoke all on function public.post_comment(text, uuid, text, text, text, text, text) from public;
revoke all on function public.report_comment(uuid, text, text) from public;
revoke all on function public.comment_hold_reason(text) from public, anon;
grant execute on function public.post_comment(text, uuid, text, text, text, text, text) to anon, authenticated;
grant execute on function public.report_comment(uuid, text, text) to anon, authenticated;
grant execute on function public.is_comment_admin() to authenticated;

-- ---------------------------------------------------------------- starter blocked words (edit on the Comments screen)

insert into public.blocked_words (word) values
  ('fuck'), ('fucking'), ('shit'), ('bitch'), ('bastard'), ('asshole'), ('dick'), ('cunt'),
  ('idiot'), ('stupid'), ('moron'), ('mumu'), ('olodo'), ('werey'), ('ashawo'),
  ('whatsapp me'), ('dm me'), ('buy now')
on conflict do nothing;
