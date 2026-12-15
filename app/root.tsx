import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLocation,
  useRouteLoaderData,
} from "react-router";

import type { Route } from "./+types/root";
import { SiteFooter } from "./components/SiteFooter";
import { SiteHeader } from "./components/SiteHeader";
import { getCategories, getSettings } from "./lib/content.server";
import "./styles/global.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Lato:ital,wght@0,400;0,700;0,900;1,400&display=swap",
  },
  { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "icon", href: "/favicon-32.png", type: "image/png", sizes: "32x32" },
  { rel: "alternate", type: "application/rss+xml", title: "PAOLEMA", href: "/feed.xml" },
];

export async function loader() {
  return { settings: getSettings(), categories: getCategories() };
}

/**
 * Content Security Policy for the public site. Scripts may only come from this site, Google Analytics and
 * Cloudflare's analytics beacon; forms may only post here, to MailerLite or to Brevo. Inline scripts stay allowed
 * because React Router's pre-rendered pages use them; article HTML is escaped at build time (content.server.ts).
 * The admin at /admin has its own page and is not covered by this tag.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.googletagmanager.com https://static.cloudflareinsights.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "connect-src 'self' https:",
  "form-action 'self' https://*.mailerlite.com https://*.sibforms.com https://*.brevo.com",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

export function useRootData() {
  return useRouteLoaderData<typeof loader>("root")!;
}

function CloudflareAnalytics({ token }: { token?: string }) {
  if (!token) return null;
  return (
    <script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon={JSON.stringify({ token })} />
  );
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
  // The Comments screen installs as its own home-screen app ("PAOLEMA Comments"); every other page uses the site's.
  const commentsApp = useLocation().pathname.startsWith("/admin/comments");
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#09213D" />
        <meta httpEquiv="Content-Security-Policy" content={CSP} />
        <Meta />
        <Links />
        <link rel="manifest" href={commentsApp ? "/admin/comments/manifest.webmanifest" : "/site.webmanifest"} />
        <link rel="apple-touch-icon" href={commentsApp ? "/admin/comments/icon-180.png" : "/apple-touch-icon.png"} />
        <Analytics id={data?.settings.ga4Id} />
        <CloudflareAnalytics token={data?.settings.cfAnalyticsToken} />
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
  // The comments admin screen is a tool, not a page of the publication: no site header, newsletter or footer.
  const pathname = useLocation().pathname;
  if (pathname.startsWith("/admin/")) return <Outlet />;
  // Article pages already have the signup in their sidebar, so the bottom band is left out there to avoid showing it twice.
  return (
    <>
      {/* Newsletter sign-up lives only in the article sidebar (decided Dec 2026): no header button, no bottom band. */}
      <SiteHeader siteName={settings.siteName} />
      <main id="main">
        <Outlet />
      </main>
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
