import { useEffect, useState } from "react";
import { Link } from "react-router";
import s from "./save.module.css";

export interface SavedItem {
  url: string;
  title: string;
  label: string;
  savedAt: string;
}

const KEY = "paolema-saved";

export function readSaved(): SavedItem[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x?.url === "string" && x.url.startsWith("/")) : [];
  } catch {
    return [];
  }
}

function writeSaved(items: SavedItem[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items.slice(0, 200)));
  } catch {
    /* storage unavailable: nothing to do */
  }
}

/** Bookmark button on articles. Saved items live only in this reader's browser; no account needed. */
export function SaveButton({ url, title, label }: { url: string; title: string; label: string }) {
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(readSaved().some((x) => x.url === url)), [url]);
  function toggle() {
    const list = readSaved().filter((x) => x.url !== url);
    if (!saved) list.unshift({ url, title, label, savedAt: new Date().toISOString() });
    writeSaved(list);
    setSaved(!saved);
  }
  return (
    <span className={s.wrap} data-pagefind-ignore>
      <button type="button" className={`${s.button} ${saved ? s.on : ""}`} aria-pressed={saved} onClick={toggle}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path d="M6 3h12v18l-6-4-6 4z" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        {saved ? "Saved" : "Save for later"}
      </button>
      {saved && (
        <Link to="/saved" className={s.link}>
          View saved
        </Link>
      )}
    </span>
  );
}

/** The reader's saved list, for the /saved page. */
export function SavedList() {
  const [items, setItems] = useState<SavedItem[] | null>(null);
  useEffect(() => setItems(readSaved()), []);
  if (!items) return null;
  if (!items.length)
    return (
      <p className={s.empty}>
        Nothing saved yet. Use <strong>Save for later</strong> at the top of any article, and it will appear here. <Link to="/library">Browse the research</Link>
      </p>
    );
  return (
    <ul className={s.list}>
      {items.map((it) => (
        <li key={it.url}>
          <div>
            <span className={s.label}>{it.label}</span>
            <Link to={it.url} className={s.title}>
              {it.title}
            </Link>
          </div>
          <button
            type="button"
            className={s.remove}
            onClick={() => {
              const next = items.filter((x) => x.url !== it.url);
              writeSaved(next);
              setItems(next);
            }}
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
