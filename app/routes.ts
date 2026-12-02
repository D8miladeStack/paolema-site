import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),

  route("reviews", "routes/listing.tsx", { id: "reviews-index" }),
  route("guides", "routes/listing.tsx", { id: "guides-index" }),
  route("updates", "routes/listing.tsx", { id: "updates-index" }),

  route("reviews/:slug", "routes/article.tsx", { id: "review" }),
  route("guides/:slug", "routes/article.tsx", { id: "guide" }),
  route("updates/:slug", "routes/article.tsx", { id: "update" }),

  route("category/:slug", "routes/category.tsx"),
  route("authors/:slug", "routes/author.tsx"),
  route("search", "routes/search.tsx"),

  route("about", "routes/page.tsx", { id: "page-about" }),
  route("how-we-review", "routes/page.tsx", { id: "page-how-we-review" }),
  route("editorial-policy", "routes/page.tsx", { id: "page-editorial-policy" }),
  route("disclosure", "routes/page.tsx", { id: "page-disclosure" }),
  route("privacy", "routes/page.tsx", { id: "page-privacy" }),
  route("medical-disclaimer", "routes/page.tsx", { id: "page-medical-disclaimer" }),
  route("contact", "routes/page.tsx", { id: "page-contact" }),
  route("terms", "routes/page.tsx", { id: "page-terms" }),

  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
