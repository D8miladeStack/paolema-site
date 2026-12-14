import type { Pick } from "~/lib/types";
import { Icon } from "./Icon";
import s from "./regulatory.module.css";

/** Official public databases readers can search. Examples only: PAOLEMA is global, so readers use their own regulator. */
const REGULATORS = [
  { name: "United States: FDA device databases", url: "https://www.fda.gov/medical-devices/device-advice-comprehensive-regulatory-assistance/medical-device-databases" },
  { name: "European Union: EUDAMED", url: "https://ec.europa.eu/tools/eudamed" },
  { name: "United Kingdom: MHRA PARD", url: "https://pard.mhra.gov.uk/" },
  { name: "Australia: TGA ARTG", url: "https://www.tga.gov.au/resources/artg" },
  { name: "Nigeria: NAFDAC Greenbook", url: "https://greenbook.nafdac.gov.ng/" },
];

/**
 * "Check the regulatory status" panel for reviews and explainers. Lists any registration numbers stored on the
 * models discussed and explains how a reader anywhere can verify a device with their own country's regulator.
 */
export function RegulatoryCheck({ picks }: { picks: Pick[] }) {
  const numbered = picks.filter((p) => p.regNumber);
  return (
    <section id="check-regulatory-status" className={s.panel} aria-labelledby="regulatory-title" data-pagefind-ignore>
      <div className={s.head}>
        <span className={s.icon}>
          <Icon name="shield" size={22} />
        </span>
        <div>
          <h2 id="regulatory-title" className={s.title}>
            Check the regulatory status
          </h2>
          <p className={s.lead}>
            Medical devices are registered, cleared or certified by a regulator in each country. Before you rely on a device, check
            its status with the regulator where you live.
          </p>
        </div>
      </div>

      {numbered.length > 0 && (
        <ul className={s.numbers}>
          {numbered.map((p) => (
            <li key={p.name}>
              <span>{p.name}</span>
              <code>{p.regulator ? `${p.regulator} · ${p.regNumber}` : p.regNumber}</code>
            </li>
          ))}
        </ul>
      )}

      <ol className={s.steps}>
        <li>
          Find the <strong>registration, clearance or certificate number</strong> and the <strong>manufacturer's name</strong> on the
          label, box or manual.
        </li>
        <li>
          Search for it in your regulator's official database. Examples:
          <ul className={s.regulators}>
            {REGULATORS.map((r) => (
              <li key={r.url}>
                <a href={r.url} target="_blank" rel="noopener">
                  {r.name}
                </a>
              </li>
            ))}
          </ul>
        </li>
        <li>
          Make sure the <strong>product name, model, manufacturer and status</strong> match the device in front of you.
        </li>
        <li>No match, or the details differ? Don't rely on the device, and report it to your regulator.</li>
      </ol>
    </section>
  );
}
