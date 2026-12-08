# Preflight website

A complete Next.js site, ready for Vercel. Everything lives in the `docs` folder.

## Deploy on Vercel

1. Put this `docs` folder in your GitHub repository, replacing the old `docs` folder.
2. In Vercel, open the project's **Settings → Build and Deployment**:
   - **Framework Preset:** Next.js
   - **Root Directory:** `docs`
   - Leave the build and install commands on their defaults.
3. Push to GitHub. Vercel deploys automatically (or use **Deployments → Redeploy**).

## Run it on your computer

```bash
cd docs
npm install
npm run dev
```

Then open http://localhost:3000.

## Add your links later

Open `docs/app/(home)/site.config.ts`:

- `gitbookUrl`: your GitBook URL. Until it's set, Docs shows a "Docs are on the way" page. Once it's set, the Docs links open GitBook and every `/docs` address forwards there.
- `githubUrl`: your repository URL. The GitHub page then shows live stars, forks and the clone command.

Once you have a custom domain, add `NEXT_PUBLIC_SITE_URL` (for example `https://preflight.dev`) in Vercel's environment variables so the sitemap and link previews use it.

## Reviews

The review form works, but submissions stay closed until you connect storage. Vercel doesn't keep files between requests, so reviews there need a database. `docs/lib/reviews.ts` has a `ReviewStore` interface for adding one. For local testing, set `PREFLIGHT_REVIEWS_STORE=file` and `PREFLIGHT_REVIEWS_ADMIN_TOKEN`, then approve reviews at `/reviews/moderate`.
