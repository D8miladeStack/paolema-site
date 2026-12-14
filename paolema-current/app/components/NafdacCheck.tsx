import type { Pick } from "~/lib/types";
import { Icon } from "./Icon";
import s from "./nafdac.module.css";

const GREENBOOK = "https://greenbook.nafdac.gov.ng/";

/**
 * "Check it's registered" panel for reviews and buying guides. Lists the NAFDAC numbers stored on the picks
 * (when any) and explains how a reader can verify a number themselves in NAFDAC's Greenbook.
 */
export function NafdacCheck({ picks }: { picks: Pick[] }) {
  const numbered = picks.filter((p) => p.nafdacNumber);
  return (
    <section id="check-nafdac" className={s.panel} aria-labelledby="nafdac-title" data-pagefind-ignore>
      <div className={s.head}>
        <span className={s.icon}>
          <Icon name="shield" size={22} />
        </span>
        <div>
          <h2 id="nafdac-title" className={s.title}>
            Check it's registered with NAFDAC
          </h2>
          <p className={s.lead}>Genuine medical devices carry a NAFDAC registration number. It takes a minute to check before you pay.</p>
        </div>
      </div>

      {numbered.length > 0 && (
        <ul className={s.numbers}>
          {numbered.map((p) => (
            <li key={p.name}>
              <span>{p.name}</span>
              <code>{p.nafdacNumber}</code>
            </li>
          ))}
        </ul>
      )}

      <ol className={s.steps}>
        <li>
          Find the <strong>NAFDAC registration number</strong> (NRN) on the box or label. It usually looks like <code>A7-1234</code> or{" "}
          <code>03-1234</code>.
        </li>
        <li>
          Search for it in{" "}
          <a href={GREENBOOK} target="_blank" rel="noopener">
            NAFDAC's Greenbook
          </a>
          , the agency's official database of registered products.
        </li>
        <li>
          Make sure the <strong>product name, manufacturer and status</strong> match what you are buying, and that the status is active.
        </li>
        <li>
          No match, or the details differ? Don't buy it. Report it to NAFDAC on <a href="tel:08001623322">0800-1-NAFDAC (0800-1-623322)</a>.
        </li>
      </ol>
    </section>
  );
}
