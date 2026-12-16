# Deployment

Glyph Studio is an assets-only Cloudflare Worker at glyph.luccelito.com. Wrangler owns the Worker and custom domain; OpenTofu owns shared infrastructure. No infrastructure apply is required.

## Local validation

Use Node.js 24 to match CI.

```sh
npm ci
npm test
npm run deploy:dry-run
npm run preview
```

Open http://127.0.0.1:4173 and verify animation playback, save/load, browser download and absence of the local export button. Use npm run dev for WSL filesystem export instead.

## Production environment

In GitHub repository Settings > Environments, create production and restrict deployment to main where supported. Add:

- Environment secret CLOUDFLARE_API_TOKEN: a dedicated deployment token, not the Dev Hub or infrastructure token.
- Environment variable CLOUDFLARE_ACCOUNT_ID: target Cloudflare account ID.

Start with the Edit Cloudflare Workers token template, review account and zone scopes, and grant the permissions required to deploy the Worker and attach the custom domain. Check that glyph.luccelito.com has no conflicting DNS record or existing Worker mapping. Scope access as narrowly as supported; an account-level token may still affect other Workers. Never paste tokens into chat or commit them.

## Release

PRs and branch pushes validate without credentials. Merge to main triggers production validation, deployment and HTTP smoke checks. Manual workflow dispatch from main is also supported. First merge requires explicit owner approval for live deployment. No server, database or R2 binding is required.

Run `npm run build && node scripts/smoke.mjs` on the deployed revision to check production. The workflow summary lists each URL. An explicit `cf-mitigated: challenge` response produces a warning and leaves that URL unverified. If every URL is challenged, a green workflow confirms deployment only. Check availability independently. Ordinary HTTP errors, network failures, invalid HTML and missing or mismatched assets fail the check after retries.

After deployment, check HTTPS, Chrome/Zen editor playback and download manually. HTTP smoke tests alone do not prove browser behavior.

## Recovery

If validation fails, fix the PR before merge. If deployment or smoke checks fail, inspect Actions logs and Cloudflare Worker versions/custom domain status. To recover a known-good application version, revert the offending commit via a reviewed PR and deploy main again. Do not delete the Worker or domain without explicit owner approval.

Wrangler is pinned as a development-only dependency; its lockfile was adapted from the working Dev Hub dependency graph and is validated by npm ci in CI.
