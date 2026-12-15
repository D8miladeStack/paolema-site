import { useCallback, useEffect, useMemo, useState } from "react";
import type { Route } from "./+types/admin-comments";
import { LogoMark } from "~/components/LogoMark";
import type { AdminComment, CommunityConfig, FeedbackRow, Session, SubscriberRow } from "~/lib/community";
import {
  REPORT_REASONS,
  addWord,
  adminFeedback,
  adminSubscribers,
  adminVotes,
  adminDelete,
  adminList,
  adminReply,
  adminUpdate,
  freshSession,
  isAdmin,
  listWords,
  loadSession,
  removeWord,
  signIn,
  signOut,
  timeAgo,
} from "~/lib/community";
import { getAllSummaries, getPipeline } from "~/lib/content.server";
import { useRootData } from "~/root";
import s from "./admin-comments.module.css";

export async function loader() {
  // Article titles for grouping comments; built into the page, so the admin screen needs no extra requests.
  return {
    titles: Object.fromEntries(getAllSummaries().map((a) => [a.url, a.title])) as Record<string, string>,
    topics: Object.fromEntries(getPipeline().map((t) => [t.key, t.title])) as Record<string, string>,
  };
}

export function meta() {
  return [
    { title: "Comments · PAOLEMA admin" },
    { name: "robots", content: "noindex, nofollow" },
    { name: "apple-mobile-web-app-capable", content: "yes" },
    { name: "mobile-web-app-capable", content: "yes" },
    { name: "apple-mobile-web-app-title", content: "PAOLEMA Comments" },
    { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
  ];
}

type View = "all" | "questions" | "comments" | "replies" | "held" | "flagged" | "words" | "insights" | "newsletter";

const VIEWS: { id: Exclude<View, "words" | "insights" | "newsletter">; label: string; short: string; tone?: "bad" | "note" }[] = [
  { id: "all", label: "All", short: "All" },
  { id: "held", label: "Held for review", short: "Held", tone: "note" },
  { id: "flagged", label: "Hidden or reported", short: "Reported", tone: "bad" },
  { id: "questions", label: "Questions", short: "Questions" },
  { id: "comments", label: "Comments", short: "Comments" },
  { id: "replies", label: "Replies", short: "Replies" },
];

const TOOLS: { id: "words" | "insights" | "newsletter"; label: string }[] = [
  { id: "words", label: "Blocked words" },
  { id: "insights", label: "Votes and feedback" },
  { id: "newsletter", label: "Newsletter" },
];

function matches(c: AdminComment, v: View) {
  switch (v) {
    case "questions":
      return c.kind === "question" && !c.parent_id;
    case "comments":
      return c.kind === "comment" && !c.parent_id;
    case "replies":
      return Boolean(c.parent_id);
    case "held":
      return c.status === "held";
    case "flagged":
      return c.status === "hidden" || c.report_count > 0;
    default:
      return true;
  }
}

let TITLES: Record<string, string> = {};
let TOPICS: Record<string, string> = {};

function articleTitle(path: string) {
  if (TITLES[path]) return TITLES[path];
  const slug = path.split("/").pop() ?? path;
  const t = slug.replace(/-/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export default function AdminComments({ loaderData }: Route.ComponentProps) {
  TITLES = loaderData.titles;
  TOPICS = loaderData.topics;
  const { settings } = useRootData();
  const cfg = settings.community;
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSession(loadSession());
    setReady(true);
  }, []);

  return (
    <div className={s.shell} data-pagefind-ignore="all">
      <header className={s.bar}>
        <a href="/admin/" className={s.brand}>
          <LogoMark height={30} />
          <span>PAOLEMA admin</span>
        </a>
        <nav className={s.barNav} aria-label="Admin">
          <a href="/admin/#/collections/reviews">Content</a>
          <a href="/admin/#/workflow">Workflow</a>
          <span className={s.barActive} aria-current="page">
            Comments
          </span>
        </nav>
        {session && cfg && (
          <button
            type="button"
            className={s.barButton}
            onClick={() => {
              signOut(cfg, session);
              setSession(null);
            }}
          >
            Sign out
          </button>
        )}
      </header>
      {!cfg ? (
        <p className={s.centerNote}>The comments database isn't connected. Add it in Site settings → Comments database.</p>
      ) : !ready ? null : session ? (
        <Board cfg={cfg} session={session} onSession={setSession} />
      ) : (
        <SignIn cfg={cfg} onSession={setSession} />
      )}
    </div>
  );
}

function SignIn({ cfg, onSession }: { cfg: CommunityConfig; onSession: (s: Session) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const sess = await signIn(cfg, email.trim(), password);
      if (!(await isAdmin(cfg, sess))) {
        signOut(cfg, sess);
        setError("This account isn't a comments admin.");
        return;
      }
      onSession(sess);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className={s.login} onSubmit={submit}>
      <h1>Sign in to moderate comments</h1>
      <p>Use the admin account created in Supabase. This is separate from your GitHub login for content.</p>
      <label>
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </label>
      <label>
        <span>Password</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </label>
      {error && <p className={s.error}>{error}</p>}
      <button type="submit" className="btn btn--primary" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

function Board({ cfg, session, onSession }: { cfg: CommunityConfig; session: Session; onSession: (s: Session | null) => void }) {
  const [rows, setRows] = useState<AdminComment[] | null>(null);
  const [error, setError] = useState("");
  const [view, setView] = useState<View>("all");
  const [article, setArticle] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const withSession = useCallback(
    async <T,>(fn: (s: Session) => Promise<T>) => {
      try {
        const fresh = await freshSession(cfg, session);
        if (fresh !== session) onSession(fresh);
        return await fn(fresh);
      } catch (e) {
        const msg = (e as Error).message;
        if (/session expired/i.test(msg)) onSession(null);
        throw e;
      }
    },
    [cfg, session, onSession],
  );

  const reload = useCallback(() => {
    withSession((s2) => adminList(cfg, s2))
      .then((r) => {
        setRows(r);
        setError("");
      })
      .catch((e: Error) => setError(e.message));
  }, [cfg, withSession]);

  useEffect(reload, [reload]);

  const all = rows ?? [];
  const byArticle = useMemo(() => {
    const m = new Map<string, number>();
    all.forEach((c) => m.set(c.article, (m.get(c.article) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const shown = all.filter(
    (c) =>
      matches(c, view) &&
      (!article || c.article === article) &&
      (!query || `${c.name} ${c.body} ${c.comment_private?.email ?? ""}`.toLowerCase().includes(query.toLowerCase())),
  );
  const groups = useMemo(() => {
    const m = new Map<string, AdminComment[]>();
    shown.forEach((c) => m.set(c.article, [...(m.get(c.article) ?? []), c]));
    return [...m.entries()];
  }, [shown]);

  const act = async (fn: (s2: Session) => Promise<unknown>) => {
    try {
      await withSession(fn);
      reload();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className={s.board}>
      <aside className={s.side}>
        <h2>View</h2>
        {VIEWS.map((v) => {
          const n = all.filter((c) => matches(c, v.id)).length;
          return (
            <button
              key={v.id}
              type="button"
              className={`${s.sideItem} ${view === v.id ? s.sideActive : ""} ${v.tone === "bad" && n ? s.toneBad : ""} ${v.tone === "note" && n ? s.toneNote : ""}`}
              onClick={() => setView(v.id)}
            >
              <span>{v.label}</span>
              <span>{n}</span>
            </button>
          );
        })}
        <h2>By article</h2>
        <button type="button" className={`${s.sideItem} ${!article ? s.sideActive : ""}`} onClick={() => setArticle(null)}>
          <span>All articles</span>
          <span>{all.length}</span>
        </button>
        {byArticle.map(([path, n]) => (
          <button key={path} type="button" className={`${s.sideItem} ${article === path ? s.sideActive : ""}`} onClick={() => setArticle(path)}>
            <span className={s.clip}>{articleTitle(path)}</span>
            <span>{n}</span>
          </button>
        ))}
        <h2>Settings and lists</h2>
        {TOOLS.map((t) => (
          <button key={t.id} type="button" className={`${s.sideItem} ${view === t.id ? s.sideActive : ""}`} onClick={() => setView(t.id)}>
            <span>{t.label}</span>
          </button>
        ))}
      </aside>

      {/* Phones and small tablets: filter chips and drop-downs replace the sidebar. */}
      <div className={s.mobileBar}>
        <div className={s.chips} role="group" aria-label="Show">
          {VIEWS.map((v) => {
            const n = all.filter((c) => matches(c, v.id)).length;
            return (
              <button
                key={v.id}
                type="button"
                aria-pressed={view === v.id}
                className={`${s.chipBtn} ${v.tone === "bad" && n ? s.toneBad : ""} ${v.tone === "note" && n ? s.toneNote : ""}`}
                onClick={() => setView(v.id)}
              >
                {v.short} <span>{n}</span>
              </button>
            );
          })}
        </div>
        <div className={s.selects}>
          <label>
            <span className="visually-hidden">Article</span>
            <select value={article ?? ""} onChange={(e) => setArticle(e.target.value || null)}>
              <option value="">All articles ({all.length})</option>
              {byArticle.map(([path, n]) => (
                <option key={path} value={path}>
                  {articleTitle(path)} ({n})
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="visually-hidden">More</span>
            <select
              value={TOOLS.some((t) => t.id === view) ? view : ""}
              onChange={(e) => setView((e.target.value || "all") as View)}
            >
              <option value="">More…</option>
              {TOOLS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <main className={s.main}>
        {error && <p className={s.error}>{error}</p>}
        {view === "words" ? (
          <Words cfg={cfg} withSession={withSession} />
        ) : view === "insights" ? (
          <Insights cfg={cfg} withSession={withSession} />
        ) : view === "newsletter" ? (
          <Newsletter cfg={cfg} withSession={withSession} />
        ) : (
          <>
            <div className={s.tools}>
              <input
                type="search"
                placeholder="Search names, messages or emails"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search comments"
              />
              <button type="button" className="btn btn--outline" onClick={reload}>
                Refresh
              </button>
            </div>
            {!rows && !error && <p className={s.muted}>Loading…</p>}
            {rows && shown.length === 0 && <p className={s.muted}>Nothing here.</p>}
            {groups.map(([path, list]) => (
              <section key={path} className={s.group}>
                <h2 className={s.groupTitle}>
                  <a href={path} target="_blank" rel="noopener">
                    {articleTitle(path)} ↗
                  </a>
                  <span>{list.length}</span>
                </h2>
                {list.map((c) => (
                  <Card key={c.id} c={c} cfg={cfg} act={act} />
                ))}
              </section>
            ))}
          </>
        )}
      </main>
    </div>
  );
}

function Card({ c, cfg, act }: { c: AdminComment; cfg: CommunityConfig; act: (fn: (s: Session) => Promise<unknown>) => Promise<void> }) {
  const [mode, setMode] = useState<"none" | "edit" | "reply" | "delete">("none");
  const [text, setText] = useState(c.body);
  const reasons = REPORT_REASONS.map((r) => ({ ...r, n: c.comment_reports.filter((x) => x.reason === r.value).length })).filter((r) => r.n);

  return (
    <article className={`${s.card} ${c.status === "hidden" ? s.cardBad : c.status === "held" ? s.cardNote : ""}`}>
      <div className={s.cardHead}>
        <div className={s.cardMeta}>
          <strong>{c.name}</strong>
          {c.is_team && <span className={`${s.chip} ${s.chipTeam}`}>Team</span>}
          {c.kind === "question" && !c.parent_id && <span className={`${s.chip} ${s.chipQ}`}>Question</span>}
          {c.parent_id && <span className={s.chip}>Reply{c.reply_to_name ? ` to @${c.reply_to_name}` : ""}</span>}
          <span className={`${s.chip} ${c.status === "published" ? s.chipOk : c.status === "held" ? s.chipQ : s.chipBad}`}>
            {c.status === "published" ? "Published" : c.status === "held" ? "Held" : "Hidden"}
          </span>
          <span className={s.time}>{timeAgo(c.created_at)}</span>
        </div>
        {c.comment_private?.email && (
          <a className={s.email} href={`mailto:${c.comment_private.email}`}>
            {c.comment_private.email}
          </a>
        )}
      </div>
      {(c.held_reason || reasons.length > 0) && (
        <p className={s.why}>
          {c.held_reason}
          {c.held_reason && reasons.length > 0 && " · "}
          {reasons.length > 0 && `Reports: ${reasons.map((r) => `${r.label} ×${r.n}`).join(", ")}`}
        </p>
      )}
      {mode === "edit" ? (
        <textarea className={s.textarea} value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={2000} />
      ) : (
        <p className={s.body}>{c.body}</p>
      )}
      {mode === "reply" && <textarea className={s.textarea} value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Reply as PAOLEMA…" />}

      <div className={s.cardActions}>
        {mode === "none" && (
          <>
            {!c.is_team && (
              <button type="button" className="btn btn--primary" onClick={() => (setText(""), setMode("reply"))}>
                Reply as PAOLEMA
              </button>
            )}
            <button type="button" className="btn btn--outline" onClick={() => (setText(c.body), setMode("edit"))}>
              Edit
            </button>
            {c.status === "published" ? (
              <button type="button" className="btn btn--outline" onClick={() => act((s2) => adminUpdate(cfg, s2, c.id, { status: "hidden" }))}>
                Hide
              </button>
            ) : (
              <button type="button" className="btn btn--outline" onClick={() => act((s2) => adminUpdate(cfg, s2, c.id, { status: "published" }))}>
                {c.status === "held" ? "Approve" : "Restore"}
              </button>
            )}
            <button type="button" className={`btn btn--outline ${s.danger}`} onClick={() => setMode("delete")}>
              Delete
            </button>
          </>
        )}
        {mode === "edit" && (
          <>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => act((s2) => adminUpdate(cfg, s2, c.id, { body: text.trim(), edited_at: new Date().toISOString() })).then(() => setMode("none"))}
            >
              Save
            </button>
            <button type="button" className="btn btn--outline" onClick={() => setMode("none")}>
              Cancel
            </button>
          </>
        )}
        {mode === "reply" && (
          <>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => text.trim().length > 1 && act((s2) => adminReply(cfg, s2, c, text.trim())).then(() => setMode("none"))}
            >
              Post reply
            </button>
            <button type="button" className="btn btn--outline" onClick={() => setMode("none")}>
              Cancel
            </button>
          </>
        )}
        {mode === "delete" && (
          <>
            <span className={s.confirm}>{c.parent_id ? "Delete this reply for good?" : "Delete this comment and all its replies for good?"}</span>
            <button type="button" className={`btn btn--primary ${s.dangerFill}`} onClick={() => act((s2) => adminDelete(cfg, s2, c.id))}>
              Delete
            </button>
            <button type="button" className="btn btn--outline" onClick={() => setMode("none")}>
              Cancel
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function Words({ cfg, withSession }: { cfg: CommunityConfig; withSession: <T>(fn: (s: Session) => Promise<T>) => Promise<T> }) {
  const [words, setWords] = useState<string[] | null>(null);
  const [word, setWord] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() => {
    withSession((s2) => listWords(cfg, s2))
      .then((r) => setWords(r.map((x) => x.word)))
      .catch((e: Error) => setError(e.message));
  }, [cfg, withSession]);
  useEffect(load, [load]);
  return (
    <section className={s.words}>
      <h2>Blocked words</h2>
      <p className={s.muted}>
        A comment containing any of these words is held for your review instead of appearing straight away. Links, email addresses and phone numbers
        are always held.
      </p>
      <form
        className={s.tools}
        onSubmit={(e) => {
          e.preventDefault();
          const w = word.trim().toLowerCase();
          if (w.length < 2) return;
          withSession((s2) => addWord(cfg, s2, w))
            .then(() => (setWord(""), load()))
            .catch((err: Error) => setError(err.message));
        }}
      >
        <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="Add a word or phrase" maxLength={40} aria-label="New blocked word" />
        <button type="submit" className="btn btn--primary">
          Add
        </button>
      </form>
      {error && <p className={s.error}>{error}</p>}
      <ul className={s.wordList}>
        {(words ?? []).map((w) => (
          <li key={w}>
            {w}
            <button
              type="button"
              aria-label={`Remove ${w}`}
              onClick={() =>
                withSession((s2) => removeWord(cfg, s2, w))
                  .then(load)
                  .catch((err: Error) => setError(err.message))
              }
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Insights({ cfg, withSession }: { cfg: CommunityConfig; withSession: <T>(fn: (s: Session) => Promise<T>) => Promise<T> }) {
  const [feedback, setFeedback] = useState<FeedbackRow[] | null>(null);
  const [votes, setVotes] = useState<{ topic: string }[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    withSession((s2) => Promise.all([adminFeedback(cfg, s2), adminVotes(cfg, s2)]))
      .then(([f, v]) => {
        setFeedback(f);
        setVotes(v);
      })
      .catch((e: Error) => setError(e.message));
  }, [cfg, withSession]);

  const byArticle = new Map<string, FeedbackRow[]>();
  (feedback ?? []).forEach((r) => byArticle.set(r.article, [...(byArticle.get(r.article) ?? []), r]));
  const voteTotals = new Map<string, number>();
  (votes ?? []).forEach((v) => voteTotals.set(v.topic, (voteTotals.get(v.topic) ?? 0) + 1));

  return (
    <section className={s.words}>
      <h2>Votes and feedback</h2>
      <p className={s.muted}>Shown when the voting and "Was this useful?" features are switched on in Site settings → Features.</p>
      {error && <p className={s.error}>{error}</p>}

      <h3 className={s.insightTitle}>Research pipeline votes</h3>
      {votes && voteTotals.size === 0 && <p className={s.muted}>No votes yet.</p>}
      <ul className={s.insightList}>
        {[...voteTotals.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([key, n]) => (
            <li key={key}>
              <span>{TOPICS[key] ?? key}</span>
              <strong>▲ {n}</strong>
            </li>
          ))}
      </ul>

      <h3 className={s.insightTitle}>Was this useful?</h3>
      {feedback && byArticle.size === 0 && <p className={s.muted}>No feedback yet.</p>}
      {[...byArticle.entries()].map(([article, rows]) => {
        const yes = rows.filter((r) => r.helpful).length;
        const notes = rows.filter((r) => r.note);
        return (
          <div key={article} className={s.card}>
            <div className={s.cardHead}>
              <strong>{articleTitle(article)}</strong>
              <span className={s.cardMeta}>
                <span className={`${s.chip} ${s.chipOk}`}>Yes {yes}</span>
                <span className={`${s.chip} ${s.chipQ}`}>Needs clarification {rows.length - yes}</span>
              </span>
            </div>
            {notes.map((r, i) => (
              <p key={i} className={s.body}>
                <span className={s.time}>{r.helpful ? "Yes" : "Needs clarification"} · {timeAgo(r.created_at)}: </span>
                {r.note}
              </p>
            ))}
          </div>
        );
      })}
    </section>
  );
}

/** Newsletter sign-ups kept in Supabase (PAOLEMA's own copy; MailerLite holds who is still subscribed). */
function Newsletter({ cfg, withSession }: { cfg: CommunityConfig; withSession: <T>(fn: (s: Session) => Promise<T>) => Promise<T> }) {
  const [rows, setRows] = useState<SubscriberRow[] | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    withSession((s2) => adminSubscribers(cfg, s2))
      .then(setRows)
      .catch((e: Error) => setError(/does not exist|schema cache/i.test(e.message) ? "The newsletter list isn't set up yet: run the later-release SQL in Supabase." : e.message));
  }, [cfg, withSession]);

  const list = rows ?? [];
  // Sign-ups per week for the last 8 weeks (weeks start on Monday).
  const weeks = useMemo(() => {
    const start = (d: Date) => {
      const x = new Date(d);
      x.setHours(0, 0, 0, 0);
      x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
      return x;
    };
    const now = start(new Date());
    return Array.from({ length: 8 }, (_, i) => {
      const from = new Date(now);
      from.setDate(from.getDate() - 7 * (7 - i));
      const to = new Date(from);
      to.setDate(to.getDate() + 7);
      return { from, n: list.filter((r) => new Date(r.created_at) >= from && new Date(r.created_at) < to).length };
    });
  }, [list]);
  const max = Math.max(1, ...weeks.map((w) => w.n));
  const byArticle = useMemo(() => {
    const m = new Map<string, number>();
    list.forEach((r) => m.set(r.article || "(unknown page)", (m.get(r.article || "(unknown page)") ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [list]);

  function download() {
    const cell = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const csv = ["email,signed_up,page", ...list.map((r) => [r.email, r.created_at.slice(0, 10), r.article ?? ""].map(cell).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `paolema-newsletter-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className={s.words}>
      <h2>Newsletter</h2>
      <p className={s.muted}>
        Your own copy of every sign-up. MailerLite sends the emails and is the record of who has confirmed or unsubscribed.
      </p>
      {error && <p className={s.error}>{error}</p>}
      {rows && (
        <>
          <div className={s.nlTop}>
            <p className={s.nlTotal}>
              <strong>{list.length}</strong> {list.length === 1 ? "sign-up" : "sign-ups"}
            </p>
            <button type="button" className="btn btn--primary" onClick={download} disabled={!list.length}>
              Download list (CSV)
            </button>
          </div>
          <h3 className={s.insightTitle}>Sign-ups per week</h3>
          <ul className={s.weekList}>
            {weeks.map((w) => (
              <li key={w.from.toISOString()}>
                <span>{w.from.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>
                <span className={s.weekBar} style={{ width: `${(w.n / max) * 100}%` }} />
                <strong>{w.n}</strong>
              </li>
            ))}
          </ul>
          <h3 className={s.insightTitle}>By page</h3>
          {byArticle.length === 0 && <p className={s.muted}>No sign-ups yet.</p>}
          <ul className={s.insightList}>
            {byArticle.map(([path, n]) => (
              <li key={path}>
                <span>{path.startsWith("/") ? articleTitle(path) : path}</span>
                <strong>{n}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
      {!rows && !error && <p className={s.muted}>Loading…</p>}
    </section>
  );
}
