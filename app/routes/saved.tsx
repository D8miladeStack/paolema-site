import { Breadcrumbs } from "~/components/ArticleBlocks";
import { SavedList } from "~/components/SaveForLater";
import s from "./pages.module.css";

export function meta() {
  return [{ title: "Saved for later | PAOLEMA" }, { name: "robots", content: "noindex" }];
}

/** Articles this reader saved. Stored only in their browser. */
export default function Saved() {
  return (
    <>
      <section className={s.pageHero}>
        <div className={`container ${s.pageHeroInner}`}>
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Saved for later" }]} />
            <h1>Saved for later</h1>
            <p>Articles you saved on this device. They are kept in your browser only; clearing its data removes them.</p>
          </div>
        </div>
      </section>
      <div className="container section">
        <SavedList />
      </div>
    </>
  );
}
