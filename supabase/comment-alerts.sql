-- PAOLEMA comment alerts: email (Resend) and WhatsApp (CallMeBot) when a comment is held for review or hidden
-- after reader reports. Run once in Supabase → SQL Editor, AFTER comments.sql.
--
-- Before running, replace the two PASTE_… values at the bottom with your own keys. Type them here in the SQL
-- Editor only: never send them in a chat or put them in the website code. They are stored encrypted in
-- Supabase Vault. Leave a key as it is to switch that channel off.

create extension if not exists pg_net;

-- Where alerts go. Not secret; only admins can read it.
create table if not exists public.comment_alert_settings (
  id             boolean primary key default true check (id),
  email          text,
  whatsapp_phone text,
  site_url       text not null default 'https://paolema.netlify.app'
);
alter table public.comment_alert_settings enable row level security;
drop policy if exists "admin alert settings" on public.comment_alert_settings;
create policy "admin alert settings" on public.comment_alert_settings for all to authenticated
  using (public.is_comment_admin()) with check (public.is_comment_admin());
revoke all on public.comment_alert_settings from anon;

insert into public.comment_alert_settings (id, email, whatsapp_phone)
values (true, 'paolemahq@gmail.com', '+2348023835697')
on conflict (id) do nothing;

-- A log of alerts sent, used to stop floods (at most 30 alerts an hour).
create table if not exists public.comment_alert_log (
  id         bigserial primary key,
  comment_id uuid,
  kind       text,
  created_at timestamptz not null default now()
);
alter table public.comment_alert_log enable row level security;
drop policy if exists "admin alert log" on public.comment_alert_log;
create policy "admin alert log" on public.comment_alert_log for select to authenticated using (public.is_comment_admin());
revoke all on public.comment_alert_log from anon;

create or replace function public.comment_alert_secret(p_name text)
returns text language sql stable security definer set search_path = public as $$
  select nullif(decrypted_secret, '') from vault.decrypted_secrets where name = p_name limit 1;
$$;
revoke all on function public.comment_alert_secret(text) from public, anon, authenticated;

create or replace function public.notify_comment_alert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  cfg      public.comment_alert_settings%rowtype;
  v_kind   text;
  v_title  text;
  v_text   text;
  v_resend text;
  v_cmb    text;
  v_sent   integer := 0;
begin
  if tg_op = 'INSERT' and new.status = 'held' then
    v_kind := 'held';
  elsif tg_op = 'UPDATE' and new.status = 'hidden' and old.status = 'published' and new.report_count >= 3 then
    v_kind := 'hidden';
  else
    return new;
  end if;

  -- Alerts must never stop a comment from being saved.
  begin
    if (select count(*) from public.comment_alert_log where created_at > now() - interval '1 hour') >= 30 then
      return new;
    end if;
    select * into cfg from public.comment_alert_settings where id;
    v_title := case v_kind when 'held' then 'Comment held for review' else 'Comment hidden after 3 reports' end;
    v_text := 'PAOLEMA: ' || v_title || E'\n'
      || 'Article: ' || new.article || E'\n'
      || 'From: ' || new.name || coalesce(' (' || new.held_reason || ')', '') || E'\n'
      || '"' || left(new.body, 140) || case when char_length(new.body) > 140 then '…' else '' end || '"' || E'\n'
      || 'Review: ' || coalesce(cfg.site_url, 'https://paolema.netlify.app') || '/admin/comments/';

    v_resend := public.comment_alert_secret('resend_api_key');
    if v_resend is not null and v_resend not like 'PASTE_%' and cfg.email is not null then
      perform net.http_post(
        url := 'https://api.resend.com/emails',
        headers := jsonb_build_object('Authorization', 'Bearer ' || v_resend, 'Content-Type', 'application/json'),
        body := jsonb_build_object(
          'from', 'PAOLEMA alerts <onboarding@resend.dev>',
          'to', jsonb_build_array(cfg.email),
          'subject', 'PAOLEMA: ' || v_title,
          'text', v_text
        )
      );
      v_sent := v_sent + 1;
    end if;

    v_cmb := public.comment_alert_secret('callmebot_api_key');
    if v_cmb is not null and v_cmb not like 'PASTE_%' and cfg.whatsapp_phone is not null then
      perform net.http_get(
        url := 'https://api.callmebot.com/whatsapp.php',
        params := jsonb_build_object('phone', cfg.whatsapp_phone, 'text', v_text, 'apikey', v_cmb)
      );
      v_sent := v_sent + 1;
    end if;

    -- Only log alerts that were actually sent, so the log shows real activity.
    if v_sent > 0 then
      insert into public.comment_alert_log (comment_id, kind) values (new.id, v_kind);
    end if;
  exception when others then
    raise warning 'PAOLEMA comment alert failed: %', sqlerrm;
  end;
  return new;
end;
$$;

drop trigger if exists comment_alert on public.comments;
create trigger comment_alert after insert or update of status on public.comments
  for each row execute function public.notify_comment_alert();

-- ---------------------------------------------------------------- your keys (replace, then Run)
-- To change a key later, paste the new value below and run this whole file again.

do $$
declare
  -- Replace these two values (keep the quotes):
  v_resend text := 'PASTE_RESEND_API_KEY_HERE';
  v_callmebot text := 'PASTE_CALLMEBOT_API_KEY_HERE';
begin
  if exists (select 1 from vault.secrets where name = 'resend_api_key') then
    if v_resend not like 'PASTE_%' then
      perform vault.update_secret((select id from vault.secrets where name = 'resend_api_key'), v_resend);
    end if;
  else
    perform vault.create_secret(v_resend, 'resend_api_key');
  end if;
  if exists (select 1 from vault.secrets where name = 'callmebot_api_key') then
    if v_callmebot not like 'PASTE_%' then
      perform vault.update_secret((select id from vault.secrets where name = 'callmebot_api_key'), v_callmebot);
    end if;
  else
    perform vault.create_secret(v_callmebot, 'callmebot_api_key');
  end if;
end $$;
