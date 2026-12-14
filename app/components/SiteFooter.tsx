import { Link } from "react-router";
import type { Category, Settings } from "~/lib/types";
import { whatsappChatUrl } from "./Contact";
import { LogoMark } from "./LogoMark";
import s from "./layout.module.css";

export function SiteFooter({ settings, categories }: { settings: Settings; categories: Category[] }) {
  const social = settings.social.filter((x) => x.url);
  const chat = whatsappChatUrl(settings.contact);
  return (
    <footer className={s.footer}>
      <div className={`container ${s.footerGrid}`}>
        <div className={s.footerBrand}>
          <span className={s.footerWordRow}>
            <LogoMark className={s.footerMark} height={36} />
            <span className={s.footerWord}>{settings.siteName}</span>
          </span>
          <p>Independent research on medical equipment.</p>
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
          <Link to="/guides">Explainers</Link>
          <Link to="/updates">Research updates</Link>
          {settings.features.library && <Link to="/library">Research library</Link>}
          {settings.features.glossary && <Link to="/glossary">Glossary</Link>}
          {settings.features.saveForLater && <Link to="/saved">Saved for later</Link>}
          <Link to="/research-pipeline">Research pipeline</Link>
          <Link to="/request-research">Request research</Link>
          <Link to="/search">Search</Link>
          <a href="/feed.xml">RSS feed</a>
        </nav>
        <nav aria-label="Trust" className={s.footerCol}>
          <span className={s.footerHead}>Trust</span>
          <Link to="/methodology">How we research</Link>
          <Link to="/disclosure">Commercial disclosure</Link>
          <Link to="/community-guidelines">Community guidelines</Link>
          <Link to="/medical-disclaimer">Medical disclaimer</Link>
        </nav>
        <nav aria-label="Company" className={s.footerCol}>
          <span className={s.footerHead}>Company</span>
          <Link to="/about">About us</Link>
          <Link to="/contact">Contact</Link>
          {chat && (
            <a href={chat} target="_blank" rel="noopener">
              WhatsApp us
            </a>
          )}
          {settings.contact.email && <a href={`mailto:${settings.contact.email}`}>{settings.contact.email}</a>}
          <Link to="/privacy">Privacy policy</Link>
          <Link to="/terms">Terms of use</Link>
        </nav>
      </div>
      <div className={`container ${s.footerLegal}`}>
        <p>
          <strong>Medical disclaimer:</strong> {settings.siteName} content is for information only and is not medical
          advice. Always consult a qualified health professional.
        </p>
        <p>
          © {new Date().getFullYear()} {settings.siteName}. All rights reserved. · <Link to="/terms">Terms of use</Link>
        </p>
      </div>
    </footer>
  );
}
