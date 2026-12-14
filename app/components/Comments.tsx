import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import type { CommunityConfig, PublicComment, ReportReason } from "~/lib/community";
import { REPORT_REASONS, fetchComments, postComment, reportComment, timeAgo } from "~/lib/community";
import s from "./comments.module.css";

type Thread = PublicComment & { replies: PublicComment[] };

/**
 * Comments and questions at the end of an article, YouTube-style: one level of replies, a Question label, PAOLEMA
 * team badge and a Report link. Loads after the article, so it never slows the page; if the database is unreachable
 * the article still works and this section says so.
 */
export function Comments({ cfg, article }: { cfg: CommunityConfig; article: string }) {
  const [items, setItems] = useState<PublicComment[] | null>(null);
  const [error, setError] = useState("");
  const [sort, setSort] = useState<"top" | "newest">("top");

  useEffect(() => {
    let live = true;
    fetchComments(cfg, article)
      .then((rows) => live && setItems(rows))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [cfg, article]);

  const threads = useMemo<Thread[]>(() => {
    const list = items ?? [];
    const tops = list.filter((c) => !c.parent_id).map((c) => ({ ...c, replies: list.filter((r) => r.parent_id === c.id) }));
    return tops.sort((a, b) =>
      sort === "top" && b.replies.length !== a.replies.length
        ? b.replies.length - a.replies.length
        : b.created_at.localeCompare(a.created_at),
    );
  }, [items, sort]);

  const add = (c: PublicComment) => setItems((prev) => [...(prev ?? []), c]);

  return (
    <section id="comments" className={s.section} aria-labelledby="comments-title" data-pagefind-ignore>
      <div className={s.head}>
        <h2 id="comments-title" className={s.title}>
          Comments and questions {items && <span className={s.count}>· {items.length}</span>}
        </h2>
        {items && items.length > 1 && (
          <div className={s.sort} role="group" aria-label="Sort comments">
            <button type="button" aria-pressed={sort === "top"} onClick={() => setSort("top")}>
              Top
            </button>
            <button type="button" aria-pressed={sort === "newest"} onClick={() => setSort("newest")}>
              Newest
            </button>
          </div>
        )}
      </div>

      <Composer cfg={cfg} article={article} parentId={null} onPosted={add} />

      {error && <p className={s.notice}>{error}</p>}
      {!items && !error && <p className={s.muted}>Loading comments…</p>}
      {items && items.length === 0 && <p className={s.muted}>No comments yet. Ask a question or share your experience.</p>}

      <ol className={s.list}>
        {threads.map((t) => (
          <ThreadItem key={t.id} t={t} cfg={cfg} article={article} onPosted={add} />
        ))}
      </ol>
    </section>
  );
}

function ThreadItem({ t, cfg, article, onPosted }: { t: Thread; cfg: CommunityConfig; article: string; onPosted: (c: PublicComment) => void }) {
  const [open, setOpen] = useState(t.replies.length <= 2);
  const [replyTo, setReplyTo] = useState<PublicComment | null>(null);
  return (
    <li className={s.thread}>
      <Entry c={t} cfg={cfg} onReply={() => setReplyTo(t)} />
      {t.replies.length > 0 && (
        <button type="button" className={s.toggle} onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? "▴ Hide replies" : `▾ ${t.replies.length} ${t.replies.length === 1 ? "reply" : "replies"}`}
        </button>
      )}
      {open && t.replies.length > 0 && (
        <ol className={s.replies}>
          {t.replies.map((r) => (
            <li key={r.id}>
              <Entry c={r} cfg={cfg} small onReply={() => setReplyTo(r)} />
            </li>
          ))}
        </ol>
      )}
      {replyTo && (
        <div className={s.replyBox}>
          <Composer
            cfg={cfg}
            article={article}
            parentId={replyTo.id}
            replyName={replyTo.parent_id ? replyTo.name : undefined}
            onPosted={(c) => {
              onPosted(c);
              setOpen(true);
              setReplyTo(null);
            }}
            onCancel={() => setReplyTo(null)}
          />
        </div>
      )}
    </li>
  );
}

function initial(name: string) {
  return (name.trim()[0] ?? "?").toUpperCase();
}

function Entry({ c, cfg, small, onReply }: { c: PublicComment; cfg: CommunityConfig; small?: boolean; onReply: () => void }) {
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  const [reportError, setReportError] = useState("");

  async function report(reason: ReportReason) {
    setReportError("");
    try {
      await reportComment(cfg, c.id, reason);
      setReported(true);
      setReporting(false);
    } catch (e) {
      setReportError((e as Error).message);
    }
  }

  return (
    <article className={`${s.entry} ${small ? s.small : ""}`}>
      <span className={`${s.avatar} ${c.is_team ? s.avatarTeam : ""}`} aria-hidden="true">
        {c.is_team ? "P" : initial(c.name)}
      </span>
      <div className={s.entryBody}>
        <p className={s.meta}>
          <strong>{c.name}</strong>
          {c.is_team && <span className={`${s.badge} ${s.badgeTeam}`}>Team</span>}
          {c.kind === "question" && <span className={`${s.badge} ${s.badgeQ}`}>Question</span>}
          <time dateTime={c.created_at} className={s.time}>
            · {timeAgo(c.created_at)}
          </time>
        </p>
        <p className={s.text}>
          {c.reply_to_name && <span className={s.mention}>@{c.reply_to_name} </span>}
          {c.body}
        </p>
        <div className={s.actions}>
          <button type="button" onClick={onReply}>
            Reply
          </button>
          {!c.is_team &&
            (reported ? (
              <span className={s.done}>Reported. Thank you.</span>
            ) : (
              <button type="button" onClick={() => setReporting(!reporting)} aria-expanded={reporting}>
                Report
              </button>
            ))}
        </div>
        {reporting && (
          <div className={s.report}>
            <strong>Why are you reporting this?</strong>
            <div className={s.reasons}>
              {REPORT_REASONS.map((r) => (
                <button key={r.value} type="button" onClick={() => report(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
            {reportError && <p className={s.error}>{reportError}</p>}
          </div>
        )}
      </div>
    </article>
  );
}

function Composer({
  cfg,
  article,
  parentId,
  replyName,
  onPosted,
  onCancel,
}: {
  cfg: CommunityConfig;
  article: string;
  parentId: string | null;
  replyName?: string;
  onPosted: (c: PublicComment) => void;
  onCancel?: () => void;
}) {
  const [kind, setKind] = useState<"comment" | "question">("comment");
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const isReply = parentId !== null;

  useEffect(() => {
    try {
      setName(localStorage.getItem("paolema-name") ?? "");
      setAgree(localStorage.getItem("paolema-agreed") === "1");
    } catch {
      /* storage unavailable */
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 1) return setMessage({ tone: "error", text: "Enter a name or nickname." });
    if (body.trim().length < 2) return setMessage({ tone: "error", text: "Write a message first." });
    if (!agree) return setMessage({ tone: "error", text: "Please agree to the community guidelines." });
    setBusy(true);
    setMessage(null);
    try {
      const res = await postComment(cfg, { article, parentId, kind, name: name.trim(), body: body.trim(), email: email.trim() });
      try {
        localStorage.setItem("paolema-name", name.trim());
        localStorage.setItem("paolema-agreed", "1");
      } catch {
        /* storage unavailable */
      }
      setBody("");
      if (res.status === "published") {
        onPosted({
          id: res.id,
          parent_id: parentId,
          reply_to_name: replyName ?? null,
          kind: isReply ? "comment" : kind,
          name: name.trim(),
          body: body.trim(),
          is_team: false,
          created_at: new Date().toISOString(),
        });
        setMessage(isReply ? null : { tone: "ok", text: "Posted. Thank you for adding to the discussion." });
      } else {
        setMessage({ tone: "ok", text: "Thank you. Your message is waiting for review and will appear once approved." });
      }
    } catch (err) {
      setMessage({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={s.composer} onSubmit={submit} noValidate>
      {!isReply && (
        <div className={s.kinds} role="radiogroup" aria-label="Type of post">
          <button type="button" role="radio" aria-checked={kind === "comment"} onClick={() => setKind("comment")}>
            Comment
          </button>
          <button type="button" role="radio" aria-checked={kind === "question"} onClick={() => setKind("question")}>
            Question
          </button>
        </div>
      )}
      <label className={s.field}>
        <span className="visually-hidden">{isReply ? "Your reply" : kind === "question" ? "Your question" : "Your comment"}</span>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={isReply ? 2 : 3}
          maxLength={2000}
          placeholder={
            isReply ? `Reply${replyName ? ` to @${replyName}` : ""}…` : kind === "question" ? "Ask a question about this article…" : "Share your experience or a comment…"
          }
        />
      </label>
      <div className={s.row}>
        <label className={s.field}>
          <span>Name or nickname</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="nickname" />
        </label>
        <label className={s.field}>
          <span>Email (optional, never shown)</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={200} autoComplete="email" />
        </label>
      </div>
      <label className={s.agree}>
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>
          I agree to the <Link to="/community-guidelines">community guidelines</Link>. No personal medical details; PAOLEMA doesn't give
          medical advice.
        </span>
      </label>
      {message && (
        <p className={message.tone === "error" ? s.error : s.ok} role={message.tone === "error" ? "alert" : "status"}>
          {message.text}
        </p>
      )}
      <div className={s.buttons}>
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Posting…" : isReply ? "Reply" : kind === "question" ? "Ask question" : "Post comment"}
        </button>
        {onCancel && (
          <button type="button" className="btn btn--outline" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
