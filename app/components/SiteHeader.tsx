import { useEffect, useState } from "react";
import { Form, Link, NavLink, useLocation } from "react-router";
import { Icon } from "./Icon";
import { LogoMark } from "./LogoMark";
import s from "./layout.module.css";

const NAV: { to: string; label: string; match?: string }[] = [
  { to: "/reviews", label: "Reviews" },
  { to: "/guides", label: "Explainers" },
  { to: "/updates", label: "Research updates" },
  { to: "/research-pipeline", label: "Coming up" },
  { to: "/about", label: "About us" },
];

export function Logo({ siteName }: { siteName: string }) {
  return (
    <Link to="/" className={s.logo} aria-label={`${siteName} home`}>
      <LogoMark className={s.logoMark} />
      <span className={s.logoWord}>{siteName}</span>
    </Link>
  );
}

export function SiteHeader({ siteName, showSubscribe = false }: { siteName: string; showSubscribe?: boolean }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className={s.header}>
      <div className={`container ${s.headerInner}`}>
        <Logo siteName={siteName} />

        <button
          type="button"
          className={s.menuButton}
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name={open ? "close" : "menu"} size={24} />
        </button>

        <div id="site-nav" className={s.navPanel} data-open={open}>
          <nav aria-label="Main" className={s.nav}>
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  isActive || (item.match && pathname.startsWith(item.match)) ? `${s.navLink} ${s.navActive}` : s.navLink
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className={s.headerActions}>
            <Form method="get" action="/search" role="search" className={s.search}>
              <Icon name="search" size={18} />
              <label htmlFor="header-q" className="visually-hidden">
                Search reviews and guides
              </label>
              <input id="header-q" name="q" type="search" placeholder="Search research" />
            </Form>
            {showSubscribe && (
              <a href="#newsletter" className={`btn btn--primary ${s.subscribe}`} onClick={() => setOpen(false)}>
                Subscribe
              </a>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
