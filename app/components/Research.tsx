import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { PipelineTopic } from "~/lib/types";
import { PIPELINE_LABEL } from "~/lib/types";
import { Icon } from "./Icon";
import c from "./contact.module.css";
import s from "./research.module.css";

const STATUS_CLASS: Record<PipelineTopic["status"], string | undefined> = {
  planned: s.stPlanned,
  research: s.stResearch,
  review: s.stReview,
  published: s.stPublished,
};

export function StatusChip({ status }: { status: PipelineTopic["status"] }) {
  return <span className={`${s.chip} ${STATUS_CLASS[status]}`}>{PIPELINE_LABEL[status]}</span>;
}

/** One topic in the pipeline. Published topics link to their article. */
export function TopicCard({ t, showStatus = true, extra }: { t: PipelineTopic; showStatus?: boolean; extra?: React.ReactNode }) {
  const inner = (
    <>
      {showStatus && <StatusChip status={t.status} />}
      <strong className={s.topicTitle}>{t.title}</strong>
      {t.summary && <span className={s.topicSummary}>{t.summary}</span>}
      {t.categoryName && <span className={s.topicCat}>{t.categoryName}</span>}
      {t.url && (
        <span className={s.topicRead}>
          Read it <Icon name="arrow" size={14} />
        </span>
      )}
      {extra}
    </>
  );
  return t.url ? (
    <Link to={t.url} className={`${s.topic} ${s.topicLink}`} prefetch="intent">
      {inner}
    </Link>
  ) : (
    <div className={s.topic}>{inner}</div>
  );
}

/** Home page strip: the next topics on the research desk, plus a card inviting suggestions. */
export function ComingUpNext({ topics }: { topics: PipelineTopic[] }) {
  if (!topics.length) return null;
  return (
    <section className="container section" aria-labelledby="coming-up-title">
      <div className="section-head">
        <div>
          <span className="eyebrow">Coming up next</span>
          <h2 id="coming-up-title">On our research desk</h2>
        </div>
        <Link to="/research-pipeline" className="section-link">
          Full pipeline →
        </Link>
      </div>
      <div className={s.strip}>
        {topics.map((t) => (
          <TopicCard key={t.title} t={t} />
        ))}
        <Link to="/request-research" className={`${s.topic} ${s.suggest}`}>
          <Icon name="plus-box" size={22} />
          <strong className={s.topicTitle}>Suggest a topic</strong>
          <span className={s.topicSummary}>Tell us what to research next.</span>
        </Link>
      </div>
    </section>
  );
}

/** Small prompt at the end of articles. */
export function RequestPrompt() {
  return (
    <aside className={s.prompt} data-pagefind-ignore>
      <span className={s.promptIcon}>
        <Icon name="search" size={20} />
      </span>
      <div>
        <strong>What should we research next?</strong>
        <span>Suggest a device, technology or question for PAOLEMA to investigate.</span>
      </div>
      <Link to="/request-research" className="btn btn--outline">
        Suggest a topic
      </Link>
    </aside>
  );
}

/** Research Request Desk form. Submissions go to the private Netlify Forms inbox ("research-request"); nothing is published. */
export function RequestForm() {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    setSent(new URLSearchParams(window.location.search).get("sent") === "1");
  }, []);
  if (sent) {
    return (
      <section className={`${c.card} ${s.formTop}`} role="status">
        <h2 className={c.title}>Thank you, your request has been received</h2>
        <p className={c.formNote}>
          Every request is read. Requests guide our planning but are not a promise to publish. Follow our progress in the{" "}
          <Link to="/research-pipeline">research pipeline</Link>.
        </p>
      </section>
    );
  }
  return (
    <form
      className={`${c.card} ${s.formTop}`}
      name="research-request"
      method="POST"
      action="/request-research?sent=1"
      data-netlify="true"
      netlify-honeypot="bot-field"
      aria-labelledby="request-form-title"
    >
      <h2 id="request-form-title" className={c.title}>
        What should we research next?
      </h2>
      <input type="hidden" name="form-name" value="research-request" />
      <p className={c.hidden}>
        <label>
          Leave this empty: <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>
      <div className={c.formGrid}>
        <label className={`${c.field} ${c.full}`}>
          <span>Topic</span>
          <input name="topic" required maxLength={200} placeholder="How accurate are wrist blood pressure monitors?" />
        </label>
        <label className={`${c.field} ${c.full}`}>
          <span>Why does it matter to you?</span>
          <textarea name="why" rows={4} required maxLength={2000} />
        </label>
        <label className={`${c.field} ${c.full}`}>
          <span>Email (optional, only if you'd like a reply)</span>
          <input name="email" type="email" autoComplete="email" maxLength={200} />
        </label>
        <label className={`${c.full} ${s.consent}`}>
          <input type="checkbox" name="consent" value="yes" required />
          <span>
            I agree that PAOLEMA may use this topic in its research planning, and I have read the{" "}
            <Link to="/community-guidelines">community guidelines</Link>.
          </span>
        </label>
      </div>
      <p className={c.formNote}>
        Please don't include personal medical details. Your email is never published. See our <Link to="/privacy">privacy policy</Link>.
      </p>
      <button type="submit" className="btn btn--primary">
        Send request
      </button>
    </form>
  );
}
