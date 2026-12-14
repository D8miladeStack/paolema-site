import { useEffect, useState } from "react";
import type { Settings } from "~/lib/types";
import { Icon } from "./Icon";
import s from "./contact.module.css";

type Contact = Settings["contact"];

/** wa.me chat link to the company number, with the greeting pre-filled. */
export function whatsappChatUrl(c: Contact): string | undefined {
  return c.whatsapp ? `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(c.whatsappMessage)}` : undefined;
}
/** Contact page panel: email and WhatsApp buttons, plus the channel when set. Renders nothing if neither is set. */
export function ContactCard({ contact }: { contact: Contact }) {
  const chat = whatsappChatUrl(contact);
  if (!contact.email && !chat) return null;
  return (
    <section className={s.card} aria-labelledby="contact-ways">
      <h2 id="contact-ways" className={s.title}>
        Talk to us
      </h2>
      <div className={s.ways}>
        {chat && (
          <a className={s.way} href={chat} target="_blank" rel="noopener">
            <span className={s.wayIcon}>
              <Icon name="whatsapp" size={22} />
            </span>
            <span>
              <strong>WhatsApp</strong>
              <span className={s.wayHint}>Chat with us, usually the fastest reply</span>
            </span>
          </a>
        )}
        {contact.email && (
          <a className={s.way} href={`mailto:${contact.email}`}>
            <span className={s.wayIcon}>
              <Icon name="mail" size={22} />
            </span>
            <span>
              <strong>{contact.email}</strong>
              <span className={s.wayHint}>Corrections, partnerships and questions about a review</span>
            </span>
          </a>
        )}
      </div>
      {contact.whatsappChannel && (
        <p className={s.channel}>
          New reviews and fake-product alerts on our{" "}
          <a href={contact.whatsappChannel} target="_blank" rel="noopener">
            WhatsApp channel
          </a>
          .
        </p>
      )}
    </section>
  );
}

/** Share row for articles: WhatsApp share and copy link. Needs no settings. */
export function ShareLinks({ title, url, label }: { title: string; url: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const share = `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }
  return (
    <div className={s.share} data-pagefind-ignore>
      <span className={s.shareLabel}>Share this {label}</span>
      <a className={s.shareBtn} href={share} target="_blank" rel="noopener" aria-label={`Share this ${label} on WhatsApp`}>
        <Icon name="whatsapp" size={18} /> WhatsApp
      </a>
      <button type="button" className={s.shareBtn} onClick={copy} aria-live="polite">
        <Icon name={copied ? "check" : "link"} size={18} /> {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}

/**
 * Contact form handled by Netlify Forms: Netlify finds it in the pre-rendered HTML at deploy time and stores
 * submissions (Netlify → Forms). No email address is exposed in the form, and the hidden field traps spam bots.
 */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    setSent(new URLSearchParams(window.location.search).get("sent") === "1");
  }, []);
  if (sent) {
    return (
      <section className={s.card} role="status">
        <h2 className={s.title}>Thank you, your message has been sent</h2>
        <p className={s.formNote}>We read every message and usually reply within two working days.</p>
      </section>
    );
  }
  return (
    <form
      className={s.card}
      name="contact"
      method="POST"
      action="/contact?sent=1"
      data-netlify="true"
      netlify-honeypot="bot-field"
      aria-labelledby="contact-form-title"
    >
      <h2 id="contact-form-title" className={s.title}>
        Send us a message
      </h2>
      <input type="hidden" name="form-name" value="contact" />
      <p className={s.hidden}>
        <label>
          Leave this empty: <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>
      <div className={s.formGrid}>
        <label className={s.field}>
          <span>Your name</span>
          <input name="name" required autoComplete="name" maxLength={120} />
        </label>
        <label className={s.field}>
          <span>Email</span>
          <input name="email" type="email" required autoComplete="email" maxLength={200} />
        </label>
        <label className={`${s.field} ${s.full}`}>
          <span>What is it about?</span>
          <select name="topic" defaultValue="Question about an article">
            <option>Question about an article</option>
            <option>Correction</option>
            <option>Partnership or advertising</option>
            <option>Something else</option>
          </select>
        </label>
        <label className={`${s.field} ${s.full}`}>
          <span>Message</span>
          <textarea name="message" rows={6} required maxLength={5000} />
        </label>
      </div>
      <p className={s.formNote}>
        We use your details only to reply. We cannot give personal medical advice. See our <a href="/privacy">privacy policy</a>.
      </p>
      <button type="submit" className="btn btn--primary">
        Send message
      </button>
    </form>
  );
}
