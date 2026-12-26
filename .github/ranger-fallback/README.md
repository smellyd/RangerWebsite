# Ranger production HTTPS

Cloudflare handles HTTPS for rangergasco.com and www.rangergasco.com. Keep both DNS names proxied, both Worker routes active and the Worker configured to fail closed. Never route the public hostnames directly to GitHub Pages. Leave the GitHub Pages custom domain blank and HTTPS enforced. The Worker reads the static site at https://smellyd.github.io/RangerWebsite/ using GitHub’s managed TLS certificate. It redirects HTTP and www to the public canonical host. It never follows an origin redirect or passes visitor credentials to GitHub.

Push to main to deploy the site. The Pages workflow publishes the public files and stamps the homepage with the commit. Check the public response for X-Ranger-Origin set to github-pages. The scheduled HTTPS workflow checks daily at 8:17 a.m. Eastern and fails on a stale homepage, fallback responses, incorrect redirects or fewer than 14 days of certificate validity. A separate job reports the result to the ranger-health-alerts Worker. The Worker emails the configured recipient on the first failure and the first subsequent success. The Worker secrets are RECIPIENT and ALERT_KEY. Keep ALERT_KEY synchronized with the RANGER_HEALTH_ALERT_KEY GitHub secret. If notification delivery fails, the job fails and the prior notification state is retained.

## Emergency copy

On network errors, unexpected redirects, rate limiting or server errors the Worker can serve the bundled release identified by X-Ranger-Fallback. It is a last-known-good snapshot and may be older than the live site. A normal 404 passes through. Keep this snapshot separate from the upstream release to preserve rollback capability.

To redeploy Worker code from the repository root, prepare the matching snapshot first. Use a fresh public directory. When refreshing the backup, set the header in worker.js to the chosen commit and include all public site paths.

```sh
mkdir .github/ranger-fallback/public
git archive 93dc121 assets css js index.html medical-gas-delivery restaurant-co2-delivery veterinary-medical-gases service-areas belmed-equipment oxygen-nitrous-gauges robots.txt sitemap.xml | tar -x -C .github/ranger-fallback/public
npx wrangler deploy --config .github/ranger-fallback/wrangler.jsonc
```

Verify the public site and follow AGENTS.md after each release. The TLS cutover keeps public page URLs, redirects, canonical tags and content unchanged. No search platform update is needed for the infrastructure change.
