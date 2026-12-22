# Stolk Webdesign redesign

Run npm ci and npm run build from the repository root. Deployment output is dist. The existing site directory remains the source for legacy routes, CMS output and generated data. The build needs network access to the existing public Supabase endpoints. It never writes to the CMS. The original build scripts may regenerate tracked files under site or content. Review those separately.

## Editing

- Shared navigation and footer live in shared. Page templates are in pages. The build normalises preview links to Vercel clean URLs.
- Edit the existing site legal documents, contact FAQ and module waitlist there. Their contents are imported each build. Use the existing CMS for prices, blog posts, project content and compatible text fields.
- A new portfolio entry without device artwork falls back to its original link. Add captures and a case template to enable the interactive viewer. Review the eight curated cases manually when projects change or are removed. Copy specific to the new design is in the templates, and some old CMS blocks have no equivalent.
- The existing calculator, account tools, campaign, signing and booking pages keep their existing layouts and paths. In particular, /website-laten-maken intentionally preserves the generated source at site/website-laten-maken.html, including the free mockup funnel, second step, and conversion tracking. Preview strips its tracking tags. The four NL/EN legal pages retain noindex and are excluded from the generated sitemap.
- The preview omits tracking tags on redesigned pages and sets noindex. Connected forms and existing APIs may still send real messages. Use mocks or staging recipients only.

## Verification

Run npx playwright install chromium then npm run check:redesign. Set CHROMIUM_PATH for a locally installed executable. The tests route requests to generated files, block external requests and mock the lead response. They check link targets, five viewport widths, the menu, project controls, intake, the separate campaign mockup funnel (including attribution, optional details and conversion calls), waitlist selection and blog filtering. This does not test live delivery, analytics, actual hosting status codes or touch hardware.

Before release verify the deployment has dist as output, check an unknown nested URL returns 404, audit consent, compare prices and project annotations, test an approved staging lead and review the mobile layout on iOS. Merge only after approval. Revert the branch changes to restore the previous pipeline.

## Release checks

Build with VERCEL_ENV=production locally to include production metadata. Run node redesign/check-seo.mjs with the same environment for sitemap, indexability, schema syntax and language pairs. Run node redesign/check-api.mjs separately for the real handlers with mocked transport. No outgoing email or data writes are needed. Real delivery and dashboard visibility require a separate controlled test.

When updating a desktop screenshot, also export a 704 × 440 WebP with the same crop and the -704 suffix. Update bz-events-hero.webp when changing the comparison artwork. The WOFF2 fonts are compressed copies of the TTF sources. Shared styles are bundled at build time.
