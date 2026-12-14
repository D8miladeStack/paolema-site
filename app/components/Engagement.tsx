import { useEffect, useState } from "react";
import type { CommunityConfig } from "~/lib/community";
import { submitFeedback, topicVotes, voteTopic } from "~/lib/community";
import s from "./engagement.module.css";

function readSet(key: string): Set<string> {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return new Set(Array.isArray(v) ? v.map(String) : []);
  } catch {
    return new Set();
  }
}

function writeSet(key: string, set: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    /* storage unavailable */
  }
}

/** Loads all vote totals once for the pipeline page. */
export function useVotes(cfg: CommunityConfig | undefined) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    if (cfg) topicVotes(cfg).then(setCounts).catch(() => undefined);
  }, [cfg]);
  return counts;
}

/** "I want this" button on planned research topics. One vote per browser; votes inform, but don't decide, priorities. */
export function VoteButton({ cfg, topic, initial }: { cfg: CommunityConfig; topic: string; initial: number }) {
  const [count, setCount] = useState(initial);
  const [voted, setVoted] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => setCount(initial), [initial]);
  useEffect(() => setVoted(readSet("paolema-votes").has(topic)), [topic]);
  async function toggle() {
    setBusy(true);
    try {
      const next = await voteTopic(cfg, topic, !voted);
      const set = readSet("paolema-votes");
      if (voted) set.delete(topic);
      else set.add(topic);
      writeSet("paolema-votes", set);
      setVoted(!voted);
      setCount(next);
    } catch {
      /* leave as it was */
    } finally {
      setBusy(false);
    }
  }
  return (
    <button
      type="button"
      className={`${s.vote} ${voted ? s.voted : ""}`}
      aria-pressed={voted}
      onClick={toggle}
      disabled={busy}
      aria-label={`${voted ? "Remove your vote" : "Vote for this topic"}: ${count} ${count === 1 ? "vote" : "votes"}`}
    >
      <span aria-hidden="true">▲ {count}</span>
      <span className={s.voteLabel}>{voted ? "You want this" : "I want this"}</span>
    </button>
  );
}

/** "Was this useful?" at the end of articles, with an optional note after the reader chooses. */
export function FeedbackBox({ cfg, article }: { cfg: CommunityConfig; article: string }) {
  const [choice, setChoice] = useState<boolean | null>(null);
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "noted" | "sent" | "error">("idle");

  useEffect(() => {
    if (readSet("paolema-feedback").has(article)) setState("sent");
  }, [article]);

  async function send(helpful: boolean, text: string) {
    try {
      await submitFeedback(cfg, article, helpful, text);
      const set = readSet("paolema-feedback");
      set.add(article);
      writeSet("paolema-feedback", set);
      return true;
    } catch {
      setState("error");
      return false;
    }
  }

  if (state === "sent") return <p className={`${s.box} ${s.thanks}`}>Thank you for your feedback.</p>;

  return (
    <section className={s.box} aria-labelledby="feedback-title" data-pagefind-ignore>
      <div className={s.row}>
        <strong id="feedback-title">Was this useful?</strong>
        <button
          type="button"
          aria-pressed={choice === true}
          onClick={async () => {
            setChoice(true);
            if (await send(true, "")) setState("noted");
          }}
        >
          Yes
        </button>
        <button
          type="button"
          aria-pressed={choice === false}
          onClick={async () => {
            setChoice(false);
            if (await send(false, "")) setState("noted");
          }}
        >
          Needs clarification
        </button>
      </div>
      {state === "noted" && (
        <form
          className={s.note}
          onSubmit={async (e) => {
            e.preventDefault();
            if (note.trim() && choice !== null && (await send(choice, note.trim()))) setState("sent");
          }}
        >
          <label>
            <span>{choice ? "Thanks! Anything we could add? (optional)" : "What was unclear? (optional)"}</span>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={1000} />
          </label>
          <div className={s.noteButtons}>
            <button type="submit" className="btn btn--primary">
              Send note
            </button>
            <button type="button" className="btn btn--outline" onClick={() => setState("sent")}>
              No thanks
            </button>
          </div>
        </form>
      )}
      {state === "error" && <p className={s.error}>That didn't go through. Please try again later.</p>}
    </section>
  );
}
