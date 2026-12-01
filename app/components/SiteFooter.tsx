import { Link } from "react-router";
import type { Category, Settings } from "~/lib/types";
import s from "./layout.module.css";

export function SiteFooter({ settings, categories }: { settings: Settings; categories: Category[] }) {
  const social = settings.social.filter((x) => x.url);
  return (
    <footer className={s.footer}>
      <div className={`container ${s.footerGrid}`}>
        <div className={s.footerBrand}>
          <span className={s.footerWord}>{settings.siteName}</span>
          <p>Independent research for buyers of medical products in Nigeria and beyond.</p>
          <p className={s.footerTagline}>{settings.tagline}</p>
          {social.length > 0 && (
            <ul className={s.social}>
              {social.map((x) => (
                <li key={x.label}>
                  <a href={x.url} rel="noopener" target="_blank">
                    {x.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <nav aria-label="Categories" className={s.footerCol}>
          <span className={s.footerHead}>Categories</span>
          {categories.map((c) => (
            <Link key={c.slug} to={`/category/${c.slug}`}>
              {c.name}
            </Link>
          ))}
        </nav>
        <nav aria-label="Read" className={s.footerCol}>
          <span className={s.footerHead}>Read</span>
          <Link to="/reviews">Reviews</Link>
          <Link to="/guides">Buying guides</Link>
          <Link to="/updates">Health updates</Link>
          <Link to="/search">Search</Link>
        </nav>
        <nav aria-label="Trust" className={s.footerCol}>
          <span className={s.footerHead}>Trust</span>
          <Link to="/how-we-review">How we review</Link>
          <Link to="/editorial-policy">Editorial policy</Link>
          <Link to="/disclosure">Affiliate disclosure</Link>
          <Link to="/medical-disclaimer">Medical disclaimer</Link>
        </nav>
        <nav aria-label="Company" className={s.footerCol}>
          <span className={s.footerHead}>Company</span>
          <Link to="/about">About us</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy policy</Link>
        </nav>
      </div>
      <div className={`container ${s.footerLegal}`}>
        <p>
          <strong>Medical disclaimer:</strong> {settings.siteName} content is for information only and is not medical
          advice. Always consult a qualified health professional.
        </p>
        <p>© {new Date().getFullYear()} {settings.siteName} · Lagos, Nigeria</p>
      </div>
    </footer>
  );
}
