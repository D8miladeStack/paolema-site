/**
 * Browser-side access to the PAOLEMA comments database (Supabase), using plain fetch against its REST API.
 * Readers use the public (publishable) key and can only read published comments and call post_comment / report_comment.
 * Everything else needs an admin login; the database's row-level security enforces that, not this file.
 */

export interface CommunityConfig {
  supabaseUrl: string;
  supabaseKey: string;
}

export interface PublicComment {
  id: string;
  parent_id: string | null;
  reply_to_name: string | null;
  kind: "comment" | "question";
  name: string;
  body: string;
  is_team: boolean;
  created_at: string;
}

export interface AdminComment extends PublicComment {
  article: string;
  status: "published" | "held" | "hidden";
  held_reason: string | null;
  report_count: number;
  edited_at: string | null;
  comment_private: { email: string | null } | null;
  comment_reports: { reason: string }[];
}

export type ReportReason = "abuse" | "cursing" | "spam" | "medical-advice" | "personal-info" | "other";

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "abuse", label: "Abuse or insults" },
  { value: "cursing", label: "Cursing" },
  { value: "spam", label: "Spam or advert" },
  { value: "medical-advice", label: "Unsafe medical advice" },
  { value: "personal-info", label: "Personal information" },
  { value: "other", label: "Other" },
];

const PUBLIC_FIELDS = "id,parent_id,reply_to_name,kind,name,body,is_team,created_at";

class CommunityError extends Error {}

async function call<T>(cfg: CommunityConfig, path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const headers: Record<string, string> = {
    apikey: cfg.supabaseKey,
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  let res: Response;
  try {
    res = await fetch(`${cfg.supabaseUrl}${path}`, { ...init, headers });
  } catch {
    throw new CommunityError("Comments are unavailable right now. Please try again later.");
  }
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    const msg = (data && (data.message || data.msg || data.error_description || data.error)) || "Something went wrong. Please try again.";
    throw new CommunityError(friendly(String(msg)));
  }
  return data as T;
}

function safeJson(t: string): any {
  try {
    return JSON.parse(t);
  } catch {
    return null;
  }
}

function friendly(msg: string): string {
  if (/posting too quickly|no longer available/i.test(msg)) return msg;
  if (/check constraint/i.test(msg)) return "Please check your name and message and try again.";
  if (/invalid login credentials/i.test(msg)) return "Wrong email or password.";
  if (/JWT expired/i.test(msg)) return "Your session expired. Please sign in again.";
  return "Something went wrong. Please try again.";
}

/** A random id kept in this browser, used for rate limits and one report per comment. Not personal data. */
export function clientId(): string {
  const make = () =>
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  try {
    let id = localStorage.getItem("paolema-client");
    if (!id || id.length < 8) {
      id = make();
      localStorage.setItem("paolema-client", id);
    }
    return id;
  } catch {
    return make();
  }
}

/* ---------------------------------------------------------------- readers */

export function fetchComments(cfg: CommunityConfig, article: string) {
  const q = new URLSearchParams({ select: PUBLIC_FIELDS, article: `eq.${article}`, order: "created_at.asc" });
  return call<PublicComment[]>(cfg, `/rest/v1/comments?${q}`);
}

export async function postComment(
  cfg: CommunityConfig,
  input: { article: string; parentId: string | null; kind: "comment" | "question"; name: string; body: string; email: string },
) {
  const rows = await call<{ id: string; status: "published" | "held" }[]>(cfg, "/rest/v1/rpc/post_comment", {
    method: "POST",
    body: JSON.stringify({
      p_article: input.article,
      p_parent: input.parentId,
      p_kind: input.kind,
      p_name: input.name,
      p_body: input.body,
      p_email: input.email,
      p_client: clientId(),
    }),
  });
  return rows[0];
}

export function reportComment(cfg: CommunityConfig, commentId: string, reason: ReportReason) {
  return call<null>(cfg, "/rest/v1/rpc/report_comment", {
    method: "POST",
    body: JSON.stringify({ p_comment: commentId, p_reason: reason, p_client: clientId() }),
  });
}

/* ---------------------------------------------------------------- newsletter */

/** Keeps PAOLEMA's own copy of a newsletter sign-up (MailerLite sends the emails and the confirmation). */
export function newsletterSignup(cfg: CommunityConfig, email: string, article: string, consent: boolean) {
  return call<null>(cfg, "/rest/v1/rpc/newsletter_signup", {
    method: "POST",
    body: JSON.stringify({ p_email: email, p_article: article, p_consent: consent, p_client: clientId() }),
  });
}

export interface SubscriberRow {
  email: string;
  article: string | null;
  created_at: string;
}

export function adminSubscribers(cfg: CommunityConfig, s: Session) {
  return call<SubscriberRow[]>(cfg, "/rest/v1/newsletter_subscribers?select=email,article,created_at&order=created_at.desc&limit=100000", {
    token: s.access_token,
  });
}

/* ---------------------------------------------------------------- votes and feedback */

export async function topicVotes(cfg: CommunityConfig): Promise<Record<string, number>> {
  const rows = await call<{ topic: string; votes: number }[]>(cfg, "/rest/v1/rpc/topic_votes", { method: "POST", body: "{}" });
  return Object.fromEntries(rows.map((r) => [r.topic, r.votes]));
}

export function voteTopic(cfg: CommunityConfig, topic: string, on: boolean) {
  return call<number>(cfg, "/rest/v1/rpc/vote_topic", {
    method: "POST",
    body: JSON.stringify({ p_topic: topic, p_client: clientId(), p_on: on }),
  });
}

export function submitFeedback(cfg: CommunityConfig, article: string, helpful: boolean, note: string) {
  return call<null>(cfg, "/rest/v1/rpc/submit_feedback", {
    method: "POST",
    body: JSON.stringify({ p_article: article, p_helpful: helpful, p_note: note, p_client: clientId() }),
  });
}

export interface FeedbackRow {
  article: string;
  helpful: boolean;
  note: string | null;
  created_at: string;
}

export function adminFeedback(cfg: CommunityConfig, s: Session) {
  return call<FeedbackRow[]>(cfg, "/rest/v1/article_feedback?select=article,helpful,note,created_at&order=created_at.desc&limit=2000", {
    token: s.access_token,
  });
}

export function adminVotes(cfg: CommunityConfig, s: Session) {
  return call<{ topic: string }[]>(cfg, "/rest/v1/pipeline_votes?select=topic&limit=10000", { token: s.access_token });
}

/* ---------------------------------------------------------------- admin */

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  email: string;
}

const SESSION_KEY = "paolema-admin-session";

/**
 * True when the Comments screen runs as the installed home-screen app. There the moderator stays signed in until they
 * press Sign out (kept in localStorage); in a normal browser tab, signing in lasts until the tab is closed.
 */
function installedApp(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  } catch {
    return false;
  }
}

function saveSession(s: Session | null) {
  try {
    if (s) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
      if (installedApp()) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    } else {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    /* private mode: stay signed in for this page only */
  }
}

export function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? (installedApp() ? localStorage.getItem(SESSION_KEY) : null);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function toSession(d: any): Session {
  return {
    access_token: d.access_token,
    refresh_token: d.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + Number(d.expires_in ?? 3600),
    email: d.user?.email ?? "",
  };
}

export async function signIn(cfg: CommunityConfig, email: string, password: string) {
  const d = await call<any>(cfg, "/auth/v1/token?grant_type=password", { method: "POST", body: JSON.stringify({ email, password }) });
  const s = toSession(d);
  saveSession(s);
  return s;
}

export function signOut(cfg: CommunityConfig, s: Session | null) {
  saveSession(null);
  if (s) call(cfg, "/auth/v1/logout", { method: "POST", token: s.access_token }).catch(() => undefined);
}

/** Returns a valid session, refreshing the access token when it is about to expire. */
export async function freshSession(cfg: CommunityConfig, s: Session): Promise<Session> {
  if (s.expires_at - 60 > Date.now() / 1000) return s;
  const d = await call<any>(cfg, "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    body: JSON.stringify({ refresh_token: s.refresh_token }),
  });
  const next = { ...toSession(d), email: s.email || d.user?.email || "" };
  saveSession(next);
  return next;
}

export async function isAdmin(cfg: CommunityConfig, s: Session) {
  const rows = await call<{ user_id: string }[]>(cfg, "/rest/v1/comment_admins?select=user_id", { token: s.access_token });
  return rows.length > 0;
}

export function adminList(cfg: CommunityConfig, s: Session) {
  const q = new URLSearchParams({
    select: `${PUBLIC_FIELDS},article,status,held_reason,report_count,edited_at,comment_private(email),comment_reports(reason)`,
    order: "created_at.desc",
    limit: "1000",
  });
  return call<AdminComment[]>(cfg, `/rest/v1/comments?${q}`, { token: s.access_token });
}

export function adminUpdate(cfg: CommunityConfig, s: Session, id: string, patch: Partial<Pick<AdminComment, "status" | "body" | "name">> & { edited_at?: string }) {
  return call<null>(cfg, `/rest/v1/comments?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    token: s.access_token,
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(patch),
  });
}

export function adminDelete(cfg: CommunityConfig, s: Session, id: string) {
  return call<null>(cfg, `/rest/v1/comments?id=eq.${encodeURIComponent(id)}`, { method: "DELETE", token: s.access_token });
}

export function adminReply(cfg: CommunityConfig, s: Session, parent: AdminComment, body: string) {
  return call<null>(cfg, "/rest/v1/comments", {
    method: "POST",
    token: s.access_token,
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      article: parent.article,
      parent_id: parent.parent_id ?? parent.id,
      reply_to_name: parent.parent_id ? parent.name : null,
      kind: "comment",
      name: "PAOLEMA",
      body,
      is_team: true,
      status: "published",
    }),
  });
}

export function listWords(cfg: CommunityConfig, s: Session) {
  return call<{ word: string }[]>(cfg, "/rest/v1/blocked_words?select=word&order=word.asc", { token: s.access_token });
}

export function addWord(cfg: CommunityConfig, s: Session, word: string) {
  return call<null>(cfg, "/rest/v1/blocked_words", {
    method: "POST",
    token: s.access_token,
    headers: { Prefer: "return=minimal,resolution=ignore-duplicates" },
    body: JSON.stringify({ word: word.trim().toLowerCase() }),
  });
}

export function removeWord(cfg: CommunityConfig, s: Session, word: string) {
  return call<null>(cfg, `/rest/v1/blocked_words?word=eq.${encodeURIComponent(word)}`, { method: "DELETE", token: s.access_token });
}

/* ---------------------------------------------------------------- formatting */

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(1, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
