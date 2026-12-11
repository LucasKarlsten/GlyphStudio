# Repository instructions

- Keep Glyph Studio simple; prefer native browser modules and minimal dependencies.
- Use feature branches and pull requests. Do not merge without owner approval.
- Never commit credentials, local environment files or generated exports.
- Do not deploy or mutate live Cloudflare resources without explicit owner approval.
- Wrangler owns this application's Worker, assets and custom domain. Shared infrastructure belongs in luccelito-infra.
- Publish only the allowlisted dist/ build, never the repository root.
- Local filesystem export is a loopback-only development capability, not a hosted API.
- Validate changes with regression tests, static build and credential-free Wrangler dry run; report checks that could not be run.
- Keep the production workflow restricted to main and the production environment.
