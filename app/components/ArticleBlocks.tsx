import { useEffect, useState } from "react";
import { Link } from "react-router";
import { formatDate, initials, img } from "~/lib/format";
import type { Article, Author, Comparison, Faq, Heading, Pick, Settings } from "~/lib/types";
import { RESEARCH_BASIS_LABEL } from "~/lib/types";
import { Icon } from "./Icon";
import s from "./article.module.css";

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className={s.crumbs}>
      <ol>
        {items.map((it, i) => (
          <li key={i}>
            {it.to ? <Link to={it.to}>{it.label}</Link> : <span aria-current="page">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Avatar({ person, size = 44 }: { person: Author; size?: number }) {
  return person.photo ? (
    <img src={img(person.photo, size * 2)} alt="" width={size} height={size} className={s.avatar} />
  ) : (
    <span className={s.avatar} style={{ width: size, height: size }} aria-hidden="true">
      {initials(person.name)}
    </span>
  );
}

export function Byline({ a }: { a: Article }) {
  const author = a.authorProfile;
  const reviewer = a.reviewerProfile;
  return (
    <div className={s.byline}>
      {author && (
        <Link to={`/authors/${author.slug}`} className={s.person}>
          <Avatar person={author} />
          <span>
            <strong>{author.name}</strong>
            <br />
            {author.role}
          </span>
        </Link>
      )}
      {reviewer && (
        <>
          <span className={s.bylineRule} aria-hidden="true" />
          <span className={s.reviewed}>
            <Icon name="shield" size={18} />
            <span>
              Medically reviewed by{" "}
              <Link to={`/authors/${reviewer.slug}`}>
                <strong>
                  {reviewer.name}
                  {reviewer.credentials ? `, ${reviewer.credentials}` : ""}
                </strong>
              </Link>
            </span>
          </span>
        </>
      )}
      <span className={s.bylineRule} aria-hidden="true" />
      <span>
        Last reviewed <time dateTime={a.lastReviewed}>{formatDate(a.lastReviewed)}</time> · {a.readMinutes} min read
      </span>
    </div>
  );
}

/**
 * Evidence label under the title: how the article was researched, whether it was tested hands-on, and when it was last
 * reviewed (PAOLEMA trust promise: say where information came from and what has not been tested).
 */
export function EvidenceLabel({ a }: { a: Article }) {
  const handsOn = a.researchBasis.includes("hands-on") || a.researchBasis.includes("lab");
  return (
    <p className={s.evidenceLabel} data-pagefind-ignore>
      {a.researchBasis.map((b) => (
        <span key={b} className={s.evidenceChip}>
          {RESEARCH_BASIS_LABEL[b]}
        </span>
      ))}
      {!handsOn && <span className={`${s.evidenceChip} ${s.evidenceChipMuted}`}>Not hands-on tested</span>}
      <Link to="/methodology" className={s.evidenceMeta}>
        How we research →
      </Link>
    </p>
  );
}

/** "What the evidence shows": what is known, what remains uncertain, and what PAOLEMA has not tested. */
export function EvidenceBox({ evidence }: { evidence: Article["evidence"] }) {
  const cols = [
    { key: "known", title: "What we know", items: evidence.known, tone: s.evKnown },
    { key: "uncertain", title: "Still uncertain", items: evidence.uncertain, tone: s.evUncertain },
    { key: "untested", title: "Not tested by us", items: evidence.untested, tone: s.evUntested },
  ].filter((c) => c.items.length > 0);
  if (!cols.length) return null;
  return (
    <section id="what-the-evidence-shows" className={s.evidenceBox} aria-labelledby="evidence-title">
      <h2 id="evidence-title" className={s.evidenceTitle}>
        What the evidence shows
      </h2>
      <div className={s.evidenceCols}>
        {cols.map((c) => (
          <div key={c.key} className={s.evidenceCol}>
            <h3 className={`${s.evidenceColTitle} ${c.tone}`}>{c.title}</h3>
            <ul>
              {c.items.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** True only when this page actually shows seller links (affiliate mode on and at least one pick has sellers). */
export function hasLiveSellers(a: Article, settings: Settings): boolean {
  return settings.affiliateMode && a.picks.some((p) => p.sellers?.length);
}

/** Shown only on pages that contain affiliate links. Until then the Commercial disclosure page covers the site. */
export function DisclosureNote() {
  return (
    <aside className={s.disclosure}>
      <strong>How we make money:</strong> Some links on this page are affiliate links. If you buy through them we may earn a
      commission, at no cost to you. It never affects our rankings. <Link to="/disclosure">Read our disclosure</Link>.
    </aside>
  );
}

function SellerLinks({ pick }: { pick: Pick }) {
  if (!pick.sellers?.length) return null;
  return (
    <ul className={s.sellers}>
      {pick.sellers.map((sl) => (
        <li key={sl.name + sl.url}>
          <a href={sl.url} rel="sponsored nofollow noopener" target="_blank" className="btn btn--primary">
            {sl.name}
            {sl.priceNgn ? ` · ${sl.priceNgn}` : ""}
            <Icon name="external" size={16} />
          </a>
          {sl.verified && <span className={s.verified}>Seller checked {formatDate(sl.verified)}</span>}
        </li>
      ))}
    </ul>
  );
}

export function PicksBox({ picks, affiliateMode }: { picks: Pick[]; affiliateMode: boolean }) {
  return (
    <section id="our-picks" className={s.panel} aria-labelledby="our-picks-title">
      <h2 id="our-picks-title" className={s.panelTitle}>
        Models discussed
      </h2>
      {picks.map((p, i) => (
        <div key={i} className={s.pick}>
          <span className={s.pickThumb}>{p.image ? <img src={img(p.image, 240)} alt="" loading="lazy" /> : <Icon name="diagnostic" size={30} strokeWidth={1.4} />}</span>
          <span className={s.pickText}>
            {p.badge && <span className={s.pickBadge}>{p.badge}</span>}
            <span className={s.pickName}>{p.name}</span>
            <span className={s.pickWhy}>{p.why}</span>
            {p.regNumber && (
              <span className={s.pickNafdac}>
                {p.regulator ? `${p.regulator} reg. no.` : "Reg. no."} {p.regNumber}
              </span>
            )}
          </span>
          {affiliateMode && p.sellers?.length ? <SellerLinks pick={p} /> : null}
        </div>
      ))}
    </section>
  );
}

export function HowWeTested({ html, criteria }: { html?: string; criteria: { title: string; text: string }[] }) {
  return (
    <section id="how-we-tested" className={s.block} aria-labelledby="how-title">
      <h2 id="how-title">How we chose</h2>
      {html && <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />}
      {criteria.length > 0 && (
        <ul className={s.criteria}>
          {criteria.map((c) => (
            <li key={c.title}>
              <strong>{c.title}</strong>
              {c.text}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function ComparisonTable({ data }: { data: Comparison }) {
  return (
    <section id="comparison" className={s.block} aria-labelledby="comparison-title">
      <h2 id="comparison-title">Side-by-side comparison</h2>
      <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="comparison-title">
        <table>
          <thead>
            <tr>
              {data.columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((r, i) => (
              <tr key={i}>
                {r.cells.map((c, j) =>
                  j === 0 ? (
                    <th key={j} scope="row" className={s.rowHead}>
                      {c}
                    </th>
                  ) : (
                    <td key={j}>{c}</td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function ProsCons({ pros, cons }: { pros: string[]; cons: string[] }) {
  return (
    <section id="pros-and-cons" className={s.prosCons} aria-label="Pros and cons">
      {pros.length > 0 && (
        <div className={s.pros}>
          <h3>What we liked</h3>
          <ul>
            {pros.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {cons.length > 0 && (
        <div className={s.cons}>
          <h3>Watch out for</h3>
          <ul>
            {cons.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Seller list, rendered only when the page has live seller links. Nothing is shown before then. */
export function WhereToBuy({ a, settings }: { a: Article; settings: Settings }) {
  if (!hasLiveSellers(a, settings)) return null;
  const withSellers = a.picks.filter((p) => p.sellers?.length);
  return (
    <section id="where-to-buy" className={s.block} aria-labelledby="wtb-title">
      <h2 id="wtb-title">Where to buy</h2>
      <p className={s.wtbIntro}>Sellers we have checked for genuine, registered stock. Prices change; confirm on the seller's page.</p>
      {withSellers.map((p) => (
        <div key={p.name} className={s.wtbRow}>
          <strong>{p.name}</strong>
          <SellerLinks pick={p} />
        </div>
      ))}
    </section>
  );
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <section id="faqs" className={s.block} aria-labelledby="faq-title">
      <h2 id="faq-title">Frequently asked questions</h2>
      <div className={s.faqs}>
        {faqs.map((f, i) => (
          <details key={i} className={s.faq} open={i === 0}>
            <summary>
              {f.q}
              <span className={s.faqSign} aria-hidden="true" />
            </summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function KeyPoints({ points }: { points: string[] }) {
  return (
    <section className={s.panel} aria-labelledby="key-title">
      <h2 id="key-title" className={s.panelTitle}>
        Key points
      </h2>
      <ol className={s.keyPoints}>
        {points.map((p, i) => (
          <li key={i}>
            <span className={s.keyNum}>{String(i + 1).padStart(2, "0")}</span>
            {p}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Sources({ sources }: { sources: { label: string; url: string }[] }) {
  return (
    <section className={s.block} aria-labelledby="sources-title">
      <h2 id="sources-title" className={s.smallH}>
        References
      </h2>
      <ul className={s.sources}>
        {sources.map((x, i) => (
          <li key={x.url || i}>
            {x.url ? (
              <a href={x.url} rel="noopener" target="_blank">
                {x.label}
              </a>
            ) : (
              x.label
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Table of contents that highlights the section in view. */
export function Toc({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState(headings[0]?.id);
  useEffect(() => {
    const els = headings.map((h) => document.getElementById(h.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "0px 0px -70% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;
  return (
    <nav aria-label="On this page" className={s.toc}>
      <span className={s.sideHead}>On this page</span>
      {headings.map((h) => (
        <a key={h.id} href={`#${h.id}`} aria-current={active === h.id ? "true" : undefined}>
          {h.text}
        </a>
      ))}
    </nav>
  );
}

export function ReadingProgress() {
  const [pct, setPct] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className={s.progress} aria-hidden="true">
      <div style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}

export function AuthorBox({ person, label }: { person: Author; label: string }) {
  return (
    <Link to={`/authors/${person.slug}`} className={s.authorBox}>
      <Avatar person={person} size={56} />
      <span>
        <span className={s.sideHead}>{label}</span>
        <strong>
          {person.name}
          {person.credentials ? `, ${person.credentials}` : ""}
        </strong>
        <span className={s.authorBio}>{person.bio}</span>
      </span>
    </Link>
  );
}

/** Visible corrections log, as promised in the Editorial policy. */
export function Corrections({ items }: { items: { date: string; note: string }[] }) {
  return (
    <section className={s.block} aria-labelledby="corrections-title">
      <h2 id="corrections-title" className={s.smallH}>
        Updates to this article
      </h2>
      <ul className={s.sources}>
        {items.map((c, i) => (
          <li key={i}>
            {c.date && <strong>{formatDate(c.date)}: </strong>}
            {c.note}
          </li>
        ))}
      </ul>
    </section>
  );
}
