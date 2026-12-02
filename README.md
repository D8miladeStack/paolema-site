# PAOLEMA — website

A trust-first blog for medical product reviews, buying guides and health updates. It is built with **React 19 + React Router 8**, with every page pre-rendered to static HTML at build time. It has an **admin dashboard (Decap CMS) at `/admin`** and **no backend**: posts are Markdown files in this repo, and Netlify rebuilds the site whenever you publish.

```
Admin (/admin) ──save──▶ GitHub repo ──commit──▶ Netlify build ──deploy──▶ paolema.com
```

## Run it on your computer

Requires Node.js 22+.

```bash
npm install
npm run dev          # site at http://localhost:5173
```

To use the admin dashboard locally (it edits files on your disk, no login needed):

```bash
npm run cms          # in a second terminal
# then open http://localhost:5173/admin/index.html
```

Production build and preview:

```bash
npm run build        # pre-renders every page, writes sitemap.xml + robots.txt, builds the search index
npm run preview      # serves build/client at http://localhost:4173
```

## Put it online (one-time setup, about 20 minutes)

1. **Create a private GitHub repo** called `paolema` and push this folder to it:
   ```bash
   git init && git add . && git commit -m "PAOLEMA site"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/paolema.git
   git push -u origin main
   ```
2. **Edit `public/admin/config.yml`**: set `backend.repo` to `YOUR-USERNAME/paolema`, then commit and push.
3. **Netlify → Add new site → Import from GitHub** and pick the repo. `netlify.toml` already sets the build command (`npm run build`) and the publish folder (`build/client`).
4. **Let the admin sign in with GitHub:**
   - GitHub → Settings → Developer settings → **OAuth Apps → New OAuth App**.
     Homepage URL: your Netlify URL. Authorization callback URL: `https://api.netlify.com/auth/done`.
   - Copy the Client ID and generate a Client secret.
   - In Netlify, open your site's configuration → **Access & security → OAuth → Install provider → GitHub**, and paste both values.
5. **Domain:** Netlify → Domain management → add `paolema.com` (and/or `paolema.com.ng`). HTTPS is automatic.
6. Visit `https://your-site/admin/`, click **Login with GitHub**, and start writing.

### Giving writers and reviewers access

Add each person as a collaborator on the GitHub repo (they need a free GitHub account). If a writer cannot use GitHub, switch to email logins with Netlify Identity: enable Identity + Git Gateway in Netlify, set `backend.name: git-gateway` in `config.yml`, and add the Netlify Identity widget script to `public/admin/index.html`.

## Using the admin dashboard

| Collection | What it controls |
| --- | --- |
| Reviews | Product reviews: picks, how we chose, comparison table, pros/cons, FAQs |
| Buying guides | Guides with key points and FAQs |
| Health updates | Short news items with sources |
| Categories | The 6 category hubs, their icons, device lists and "Start here" guide |
| Authors & reviewers | Bios shown on articles and author pages |
| Trust & legal pages | About, How we review, Editorial policy, Disclosure, Privacy, Medical disclaimer, Contact |
| Site settings | Home hero, featured review, trust strip, newsletter, affiliate mode, Google Analytics |

**Publishing flow:** posts move through **Drafts → In review → Ready → Publish** on the *Workflow* tab. Each stage is a branch and pull request, so a reviewer can check content before it goes live. Publishing merges it, and the site is live about a minute later.

**Newsletter:** create a form in MailerLite or Brevo, copy its form *action URL* into *Site settings → Newsletter → Form URL*, and set the email field name (`fields[email]` for MailerLite, `EMAIL` for Brevo). Until then, the forms show a "sign-ups open soon" message.

**Phase 2 — affiliate links:** add sellers to each pick in a review (name, affiliate link, ₦ price, date checked), then turn on *Site settings → Affiliate mode*. Reviews then show seller buttons with `rel="sponsored"` and the disclosure wording.

## Before launch: replace the placeholder content

The starter articles and author bios use **[square-bracket placeholders]** so the layout can be checked. Replace them in the dashboard (or delete the samples) before going live. The privacy policy is a template — have it checked for the Nigeria Data Protection Act 2023.

## Project structure

```
app/
  routes/          home, article (reviews/guides/updates), category, listing, author, search, page, not-found
  components/      header, footer, cards, article blocks, newsletter, SEO, icons
  lib/             content.server.ts (reads /content at build time), types, formatting
  styles/          tokens.css (brand colours, type, spacing) + global.css
content/           everything the admin edits: reviews, guides, updates, categories, authors, pages, settings.yml
public/admin/      the admin dashboard (index.html, config.yml, preview styles)
public/uploads/    images uploaded from the dashboard
scripts/postbuild.mjs   404.html, sitemap.xml, robots.txt, Pagefind search index
react-router.config.ts  pre-render list (every published post is added automatically)
netlify.toml       build settings and headers
```

## SEO built in

Every page is static HTML with its own title, description, canonical URL and Open Graph tags. Articles include Article, BreadcrumbList and FAQPage structured data. `sitemap.xml` and `robots.txt` are generated on every build from the Site URL in settings.

## Claims policy

The site currently describes its reviews as **research-based**. There is no medical reviewer yet, so "Clinician-reviewed" has been removed everywhere (hero, trust strip, listing intro, category sidebar, How we review, Editorial policy). The reviewer feature is still in the code: when a real, named health professional checks articles, add them under *Authors & reviewers*, set them as *Medical reviewer* on those articles, and restore the claim in *Site settings*.

Reviews use a **How we chose** section. Only say a product was tested when it was used hands-on.

Legal pages: *Terms of use* (`/terms`, copyright and what PAOLEMA does not do), *Affiliate disclosure*, *Medical disclaimer*, *Editorial policy*, *Privacy policy*. Have the Terms and Privacy pages checked by a Nigerian lawyer.
