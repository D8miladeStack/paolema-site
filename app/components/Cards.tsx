import { Link } from "react-router";
import { formatDate, img } from "~/lib/format";
import type { ArticleSummary, Category, CategoryIcon } from "~/lib/types";
import { KIND_LABEL } from "~/lib/types";
import { Icon } from "./Icon";
import s from "./blocks.module.css";

/** Image if the editor uploaded one, otherwise a branded panel with the category icon. */
export function Media({
  src,
  alt,
  icon,
  className,
  iconSize = 72,
  children,
}: {
  src?: string;
  alt?: string;
  icon?: CategoryIcon;
  className?: string;
  iconSize?: number;
  children?: React.ReactNode;
}) {
  return (
    <div className={`${s.media} ${className ?? ""}`}>
      {src ? (
        <img src={img(src, 1200)} alt={alt ?? ""} loading="lazy" decoding="async" />
      ) : (
        <span className={s.mediaIcon}>
          <Icon name={icon ?? "diagnostic"} size={iconSize} strokeWidth={1.2} />
        </span>
      )}
      {children}
    </div>
  );
}

export function ArticleCard({
  a,
  icon,
  tag,
}: {
  a: ArticleSummary;
  icon?: CategoryIcon;
  tag?: string;
}) {
  const label = tag ?? a.badge ?? KIND_LABEL[a.kind];
  return (
    <Link to={a.url} className={s.card} prefetch="intent">
      <Media src={a.hero} alt={a.heroAlt} icon={icon} className={s.cardMedia} iconSize={56}>
        <span className={s.cardTag}>{label}</span>
      </Media>
      <div className={s.cardBody}>
        <span className={s.cardCat}>{a.categoryName ?? a.topic ?? KIND_LABEL[a.kind]}</span>
        <h3 className={s.cardTitle}>{a.title}</h3>
        {a.dek && <p className={s.cardDek}>{a.dek}</p>}
        <div className={s.cardMeta}>
          <span>Updated {formatDate(a.lastReviewed)}</span>
          <span>{a.readMinutes} min read</span>
        </div>
      </div>
    </Link>
  );
}

export function GuideRow({ a, index }: { a: ArticleSummary; index: number }) {
  return (
    <Link to={a.url} className={s.guideRow} prefetch="intent">
      <span className={s.guideNum}>{String(index + 1).padStart(2, "0")}</span>
      <span className={s.guideText}>
        <span className={s.guideTitle}>{a.title}</span>
        {a.dek && <span className={s.guideDek}>{a.dek}</span>}
      </span>
      <Icon name="arrow" size={20} className={s.guideArrow} />
    </Link>
  );
}

export function UpdateItem({ a }: { a: ArticleSummary }) {
  return (
    <Link to={a.url} className={s.updateItem} prefetch="intent">
      <span className={s.updateMeta}>
        {(a.topic ?? "Update").toUpperCase()} · {formatDate(a.date)}
      </span>
      <span className={s.updateTitle}>{a.title}</span>
    </Link>
  );
}

export function CategoryTile({ c, active }: { c: Category; active?: boolean }) {
  return (
    <Link to={`/category/${c.slug}`} className={`${s.catTile} ${active ? s.catTileActive : ""}`} prefetch="intent">
      <Icon name={c.icon} size={34} strokeWidth={1.6} />
      <span>
        <span className={s.catName}>{c.name}</span>
        <span className={s.catShort}>{c.short}</span>
      </span>
    </Link>
  );
}

export function TrustStrip({ items }: { items: string[] }) {
  const icons = ["shield", "person", "plus-box", "clock"] as const;
  return (
    <section className={s.trust} aria-label="How PAOLEMA researches">
      <ul className={`container ${s.trustList}`}>
        {items.map((t, i) => (
          <li key={t}>
            <Link to="/methodology" className={s.trustLink}>
              <Icon name={icons[i % icons.length]} size={20} />
              {t}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
