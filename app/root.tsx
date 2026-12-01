import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { NewsletterBand } from "./components/NewsletterForm";
import { getCategories, getSettings } from "./lib/content.server";
import "./styles/global.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,400;0,700;0,900;1,400&display=swap",
  },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
];

export async function loader() {
  return { settings: getSettings(), categories: getCategories() };
}

export function useRootData() {
  return useRouteLoaderData<typeof loader>("root")!;
}

function Analytics({ id }: { id?: string }) {
  if (!id) return null;
  return (
    <>
      <script async src={`https://www.googletagmanager.com/gtag/js?id=${id}`} />
      <script
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');`,
        }}
      />
    </>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");
  return (
    <html lang="en-NG">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#09213D" />
        <Meta />
        <Links />
        <Analytics id={data?.settings.ga4Id} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App({ loaderData }: Route.ComponentProps) {
  const { settings, categories } = loaderData;
  return (
    <>
      <SiteHeader siteName={settings.siteName} />
      <main id="main">
        <Outlet />
      </main>
      <NewsletterBand newsletter={settings.newsletter} />
      <SiteFooter settings={settings} categories={categories} />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="main" className="container" style={{ padding: "96px var(--gutter)", maxWidth: 720 }}>
      <span className="eyebrow">{notFound ? "404" : "Error"}</span>
      <h1 style={{ fontSize: "var(--fs-3xl)", margin: "12px 0 16px" }}>
        {notFound ? "We couldn't find that page" : "Something went wrong"}
      </h1>
      <p style={{ color: "var(--muted)", fontSize: "var(--fs-md)", marginBottom: 24 }}>
        {notFound ? "It may have moved, or the link may be wrong." : "Please try again in a moment."}
      </p>
      <Link to="/" className="btn btn--primary">
        Back to the home page
      </Link>
    </main>
  );
}
