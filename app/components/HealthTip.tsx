import type { Article } from "~/lib/types";
import { Icon } from "./Icon";
import s from "./healthtip.module.css";

/** The host name of a source link, e.g. "who.int", for "Read the original on who.int". */
function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "the source's website";
  }
}

/** Shown on every health tip. Not editable: it is part of the Health tips rules. */
export function SafetyNote() {
  return (
    <p className={s.safety}>
      <Icon name="shield" size={20} />
      <span>
        <strong>General information, not medical advice.</strong> If you have a health condition, are pregnant or take medicines, ask a
        health professional first. In an emergency, contact local emergency services.
      </span>
    </p>
  );
}

/** The blocks for the tip's type: Tip → numbered steps; News → what happened / what it means; Safety notice → who / what to do. */
export function TipBlocks({ a }: { a: Article }) {
  const t = a.tip;
  if (!t) return null;
  const type = a.tipType ?? "news";
  if (type === "tip" && t.steps.length > 0) {
    return (
      <ol className={s.steps} aria-label="Steps">
        {t.steps.map((step, i) => (
          <li key={i}>
            <span className={s.stepNum} aria-hidden="true">
              {i + 1}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
    );
  }
  const pairs =
    type === "safety"
      ? [
          ["Who is affected", t.whoAffected],
          ["What to do now", t.whatToDo],
        ]
      : type === "news"
        ? [
            ["What happened", t.whatHappened],
            ["What it means for you", t.whatItMeans],
          ]
        : [];
  const shown = pairs.filter(([, text]) => text);
  if (!shown.length) return null;
  return (
    <div className={`${s.pairs} ${type === "safety" ? s.pairsSafety : s.pairsNews}`}>
      {shown.map(([title, text]) => (
        <section key={title} className={s.pair}>
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
    </div>
  );
}

/** "Source · Read the original on who.int" at the end of a health tip. */
export function TipSource({ a }: { a: Article }) {
  if (!a.sourceName && !a.sourceUrl) return null;
  return (
    <p className={s.source}>
      <span className={s.sourceLabel}>Source</span>
      <span>
        {a.sourceName}
        {a.sourceUrl && (
          <>
            {a.sourceName ? " · " : ""}
            <a href={a.sourceUrl} target="_blank" rel="noopener">
              Read the original on {host(a.sourceUrl)} <Icon name="external" size={14} />
            </a>
          </>
        )}
      </span>
    </p>
  );
}
