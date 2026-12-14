import { Link } from "react-router";
import type { Route } from "./+types/pipeline";
import { Breadcrumbs } from "~/components/ArticleBlocks";
import { useVotes, VoteButton } from "~/components/Engagement";
import { TopicCard } from "~/components/Research";
import { Seo } from "~/components/Seo";
import { getPipeline } from "~/lib/content.server";
import type { PipelineTopic } from "~/lib/types";
import { PIPELINE_LABEL } from "~/lib/types";
import { useRootData } from "~/root";
import r from "~/components/research.module.css";
import s from "./pages.module.css";

const ORDER: PipelineTopic["status"][] = ["planned", "research", "review", "published"];

export async function loader() {
  return { topics: getPipeline() };
}

export default function Pipeline({ loaderData }: Route.ComponentProps) {
  const { settings } = useRootData();
  const { topics } = loaderData;
  const voting = settings.features.voting ? settings.community : undefined;
  const votes = useVotes(voting);
  const title = "Research pipeline";
  const description = "What PAOLEMA is planning, researching and reviewing, and what we have recently published.";
  return (
    <>
      <Seo siteUrl={settings.siteUrl} siteName={settings.siteName} title={title} description={description} path="/research-pipeline" />
      <section className={s.pageHero}>
        <div className={`container ${s.pageHeroInner}`}>
          <div className={s.pageHeroCopy}>
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: title }]} />
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>
      </section>
      <div className="container section">
        <div className={r.board}>
          {ORDER.map((status) => {
            const items = topics.filter((t) => t.status === status).slice(0, status === "published" ? 6 : undefined);
            return (
              <section key={status} className={r.column} aria-labelledby={`col-${status}`}>
                <h2 id={`col-${status}`} className={r.columnHead}>
                  {PIPELINE_LABEL[status]}
                  <span className={r.columnCount}>{items.length}</span>
                </h2>
                {items.map((t) => (
                  <TopicCard
                    key={t.title}
                    t={t}
                    showStatus={false}
                    extra={voting && status !== "published" ? <VoteButton cfg={voting} topic={t.key} initial={votes[t.key] ?? 0} /> : undefined}
                  />
                ))}
                {items.length === 0 && <p className={r.empty}>Nothing here right now.</p>}
              </section>
            );
          })}
        </div>
        <p className={r.boardNote}>
          Statuses show progress, not publication dates. Topics may change as the evidence comes in.
          {voting && " Votes inform our priorities but don't decide them."}{" "}
          <Link to="/request-research">Suggest a topic →</Link>
        </p>
      </div>
    </>
  );
}
