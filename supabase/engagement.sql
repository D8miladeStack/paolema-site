-- PAOLEMA reader engagement: research-pipeline votes and "Was this useful?" feedback.
-- Run once in Supabase → SQL Editor, AFTER comments.sql. Safe to run again.
-- Readers can only vote, read vote totals and send feedback through the functions below; only admins can read the details.

create table if not exists public.pipeline_votes (
  topic      text not null check (topic ~ '^[a-z0-9-]{1,120}$'),
  client_id  text not null check (char_length(client_id) between 8 and 64),
  created_at timestamptz not null default now(),
  primary key (topic, client_id)
);

create table if not exists public.article_feedback (
  id         uuid primary key default gen_random_uuid(),
  article    text not null check (article ~ '^/(reviews|guides|health-tips|updates)/[a-z0-9-]{1,120}$'),
  helpful    boolean not null,
  note       text check (note is null or char_length(note) <= 1000),
  client_id  text not null check (char_length(client_id) between 8 and 64),
  created_at timestamptz not null default now(),
  unique (article, client_id)
);

alter table public.pipeline_votes   enable row level security;
alter table public.article_feedback enable row level security;

drop policy if exists "admin votes" on public.pipeline_votes;
create policy "admin votes" on public.pipeline_votes for all to authenticated
  using (public.is_comment_admin()) with check (public.is_comment_admin());
drop policy if exists "admin feedback" on public.article_feedback;
create policy "admin feedback" on public.article_feedback for all to authenticated
  using (public.is_comment_admin()) with check (public.is_comment_admin());

revoke all on public.pipeline_votes, public.article_feedback from anon;
grant select, delete on public.pipeline_votes, public.article_feedback to authenticated;

-- Vote for a topic, or take the vote back (p_on = false). Returns the topic's new total.
create or replace function public.vote_topic(p_topic text, p_client text, p_on boolean default true)
returns integer language plpgsql security definer set search_path = public as $$
begin
  if p_client is null or char_length(p_client) not between 8 and 64 then raise exception 'Invalid request'; end if;
  if p_on then
    insert into public.pipeline_votes (topic, client_id) values (p_topic, p_client) on conflict do nothing;
  else
    delete from public.pipeline_votes where topic = p_topic and client_id = p_client;
  end if;
  return (select count(*) from public.pipeline_votes where topic = p_topic);
end;
$$;

-- Vote totals for the pipeline page.
create or replace function public.topic_votes()
returns table (topic text, votes integer) language sql stable security definer set search_path = public as $$
  select topic, count(*)::integer from public.pipeline_votes group by topic;
$$;

-- "Was this useful?": one answer per article per browser; answering again replaces the earlier answer.
create or replace function public.submit_feedback(p_article text, p_helpful boolean, p_note text, p_client text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_client is null or char_length(p_client) not between 8 and 64 then raise exception 'Invalid request'; end if;
  insert into public.article_feedback (article, helpful, note, client_id)
  values (p_article, p_helpful, nullif(btrim(left(p_note, 1000)), ''), p_client)
  on conflict (article, client_id) do update
    set helpful = excluded.helpful, note = coalesce(excluded.note, public.article_feedback.note), created_at = now();
end;
$$;

revoke all on function public.vote_topic(text, text, boolean) from public;
revoke all on function public.topic_votes() from public;
revoke all on function public.submit_feedback(text, boolean, text, text) from public;
grant execute on function public.vote_topic(text, text, boolean) to anon, authenticated;
grant execute on function public.topic_votes() to anon, authenticated;
grant execute on function public.submit_feedback(text, boolean, text, text) to anon, authenticated;
