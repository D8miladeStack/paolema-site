import { useId, useState } from "react";
import type { Settings } from "~/lib/types";
import s from "./blocks.module.css";

/**
 * Posts straight to the email provider set in Site settings (MailerLite, Brevo…),
 * so no backend is needed. Until a form URL is set, it explains that instead of failing.
 */
export function NewsletterForm({
  newsletter,
  variant = "band",
  buttonLabel = "Subscribe",
  source,
}: {
  newsletter: Settings["newsletter"];
  variant?: "band" | "stack" | "dark";
  buttonLabel?: string;
  source?: string;
}) {
  const id = useId();
  const [note, setNote] = useState("");
  const connected = Boolean(newsletter.formAction);

  return (
    <form
      className={`${s.nlForm} ${s[`nl_${variant}`]}`}
      action={connected ? newsletter.formAction : undefined}
      method="post"
      target="_blank"
      onSubmit={(e) => {
        if (!connected) {
          e.preventDefault();
          setNote("Sign-ups open soon — the newsletter is being set up.");
        }
      }}
    >
      <label htmlFor={id} className="visually-hidden">
        Email address
      </label>
      <input id={id} type="email" name={newsletter.emailField} placeholder="you@example.com" required autoComplete="email" />
      {source && <input type="hidden" name="fields[source]" value={source} />}
      <button type="submit" className={`btn ${variant === "dark" ? "btn--cyan" : "btn--navy"}`}>
        {buttonLabel}
      </button>
      <p className={s.nlNote} role="status">
        {note}
      </p>
    </form>
  );
}

export function NewsletterBand({ newsletter }: { newsletter: Settings["newsletter"] }) {
  return (
    <section id="newsletter" className="container section" aria-labelledby="newsletter-title">
      <div className={s.nlBand}>
        <div className={s.nlCopy}>
          <h2 id="newsletter-title">{newsletter.title}</h2>
          <p>{newsletter.text}</p>
        </div>
        <NewsletterForm newsletter={newsletter} />
      </div>
    </section>
  );
}
