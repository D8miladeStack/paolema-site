import { useState } from "react";
import { img } from "~/lib/format";
import type { Article } from "~/lib/types";
import { FORMAT_LABEL } from "~/lib/types";
import s from "./explainer.module.css";

/**
 * The block for an explainer's format, shown near the top: How it works (diagram + numbered parts), Step by step,
 * Checklist (readers can tick items; not saved) or Myth or fact. Nothing is shown when the format's list is empty.
 */
export function ExplainerBlock({ a }: { a: Article }) {
  const e = a.explainer;
  const format = a.format ?? "classic";
  if (!e || format === "classic") return null;
  const title = (
    <h2 id="format-block" className={s.title}>
      {FORMAT_LABEL[format]}
    </h2>
  );

  if (format === "how" && e.parts.length) {
    return (
      <section className={`${s.block} ${s.how}`} aria-labelledby="format-block">
        {title}
        <div className={e.diagram ? s.howGrid : undefined}>
          {e.diagram && (
            <figure className={s.diagram}>
              <img src={img(e.diagram, 900)} alt={e.diagramAlt} loading="lazy" decoding="async" />
            </figure>
          )}
          <ol className={s.parts}>
            {e.parts.map((p, i) => (
              <li key={i}>
                <span className={s.num}>{i + 1}</span>
                <span>
                  <strong>{p.name}</strong>
                  {p.text && <span className={s.partText}>{p.text}</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  if (format === "steps" && e.steps.length) {
    return (
      <section className={`${s.block} ${s.steps}`} aria-labelledby="format-block">
        {title}
        <ol className={s.stepList}>
          {e.steps.map((st, i) => (
            <li key={i}>
              <span className={s.num}>{i + 1}</span>
              <div className={s.stepBody}>
                <strong>{st.title}</strong>
                {st.text && <p>{st.text}</p>}
                {st.image && <img src={img(st.image, 900)} alt={st.imageAlt} loading="lazy" decoding="async" />}
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  if (format === "checklist" && e.checklist.length) return <Checklist items={e.checklist} title={title} />;

  if (format === "myths" && e.myths.length) {
    return (
      <section className={`${s.block} ${s.myths}`} aria-labelledby="format-block">
        {title}
        <div className={s.mythGrid}>
          {e.myths.map((m, i) => (
            <article key={i} className={s.myth}>
              <p className={s.mythLine}>
                <span className={s.mythTag}>Myth</span>
                {m.myth}
              </p>
              <p className={s.factLine}>
                <span className={s.factTag}>Fact</span>
                <span>
                  {m.fact}
                  {m.source && <span className={s.mythSource}> Source: {m.source}</span>}
                </span>
              </p>
            </article>
          ))}
        </div>
      </section>
    );
  }
  return null;
}

function Checklist({ items, title }: { items: { item: string; why: string }[]; title: React.ReactNode }) {
  const [done, setDone] = useState<boolean[]>(() => items.map(() => false));
  const count = done.filter(Boolean).length;
  return (
    <section className={`${s.block} ${s.checklist}`} aria-labelledby="format-block">
      <div className={s.checkHead}>
        {title}
        <span className={s.checkCount} aria-live="polite">
          {count} of {items.length} checked
        </span>
      </div>
      <ul className={s.checkList}>
        {items.map((c, i) => (
          <li key={i}>
            <label>
              <input
                type="checkbox"
                checked={done[i]}
                onChange={(ev) => setDone((d) => d.map((v, j) => (j === i ? ev.target.checked : v)))}
              />
              <span>
                <strong>{c.item}</strong>
                {c.why && <span className={s.partText}>{c.why}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}
