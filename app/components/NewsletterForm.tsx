import { useId, useState } from "react";
import { Link } from "react-router";
import { newsletterSignup, type CommunityConfig } from "~/lib/community";
import type { Settings } from "~/lib/types";
import s from "./blocks.module.css";

/**
 * Newsletter sign-up. With consent ticked, the email is (1) saved to PAOLEMA's own list in Supabase, when the comments
 * database is connected, and (2) sent to the email provider set in Site settings (MailerLite), which emails the reader a
 * confirmation link (double opt-in). Until a form URL is set, it explains that instead of failing.
 */
export function NewsletterForm({
  newsletter,
  variant = "band",
  buttonLabel = "Subscribe",
  cfg,
  article = "",
}: {
  newsletter: Settings["newsletter"];
  variant?: "band" | "stack" | "dark";
  buttonLabel?: string;
  /** Comments database, for PAOLEMA's own copy of the list. */
  cfg?: CommunityConfig;
  /** The page the reader signed up on. */
  article?: string;
}) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const connected = Boolean(newsletter.formAction);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!connected) {
      setNote("Sign-ups open soon. The newsletter is being set up.");
      return;
    }
    if (!consent) {
      setNote("Please tick the box to agree to receive emails.");
      return;
    }
    setBusy(true);
    setNote("");
    // 1. PAOLEMA's own copy. A failure here must not stop the sign-up itself.
    if (cfg) await newsletterSignup(cfg, email.trim(), article, true).catch(() => undefined);
    // 2. The email provider. Its reply can't be read from another site, so success is assumed once the request is sent.
    try {
      const body = new FormData();
      body.append(newsletter.emailField, email.trim());
      body.append("ml-submit", "1");
      body.append("anticsrf", "true");
      await fetch(newsletter.formAction, { method: "POST", body, mode: "no-cors" });
      setDone(true);
    } catch {
      setNote("Couldn't reach the email service. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <p className={`${s.nlDone} ${s[`nl_${variant}`]}`} role="status">
        <strong>Almost done.</strong> Check your inbox and click the link to confirm.
      </p>
    );
  }

  return (
    <form className={`${s.nlForm} ${s[`nl_${variant}`]}`} onSubmit={submit} noValidate={false}>
      <label htmlFor={id} className="visually-hidden">
        Email address
      </label>
      <input
        id={id}
        type="email"
        name="email"
        placeholder="you@example.com"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <label className={s.nlConsent}>
        <input type="checkbox" checked={consent} onChange={(e) => (setConsent(e.target.checked), setNote(""))} required />
        <span>
          I agree to receive PAOLEMA emails. Unsubscribe anytime. <Link to="/privacy">Privacy</Link>
        </span>
      </label>
      <button type="submit" className={`btn ${variant === "dark" ? "btn--cyan" : "btn--navy"}`} disabled={busy}>
        {busy ? "Subscribing…" : buttonLabel}
      </button>
      <p className={s.nlNote} role="status">
        {note}
      </p>
    </form>
  );
}

export function NewsletterBand({ newsletter, cfg }: { newsletter: Settings["newsletter"]; cfg?: CommunityConfig }) {
  return (
    <section id="newsletter" className="container section" aria-labelledby="newsletter-title">
      <div className={s.nlBand}>
        <div className={s.nlCopy}>
          <h2 id="newsletter-title">{newsletter.title}</h2>
          <p>{newsletter.text}</p>
        </div>
        <NewsletterForm newsletter={newsletter} cfg={cfg} />
      </div>
    </section>
  );
}
