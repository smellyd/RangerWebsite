#!/usr/bin/env bash
set -euo pipefail

# Verify both the publicly trusted chain and the remaining life of each leaf.
for host in rangergasco.com www.rangergasco.com smellyd.github.io; do
  echo "Checking $host"
  path=/
  if [[ "$host" == smellyd.github.io ]]; then path=/RangerWebsite/; fi
  curl -fsSI --max-time 20 "https://$host$path" -o /dev/null
  openssl s_client -connect "$host:443" -servername "$host" </dev/null 2>/dev/null |
    openssl x509 -noout -enddate -checkend 1209600
done

tmp=$(mktemp -d)
trap 'rm -f "$tmp/headers" "$tmp/body"; rmdir "$tmp"' EXIT
for path in / /oxygen-nitrous-gauges/ /sitemap.xml /robots.txt /css/site.css /js/gauges.js /assets/RangerGasCo.svg; do
  echo "Checking $path"
  code=$(curl -sS --max-time 20 -D "$tmp/headers" -o "$tmp/body" -w '%{http_code}' "https://rangergasco.com$path")
  [[ "$code" == 200 ]]
  grep -qi '^x-ranger-origin: github-pages' "$tmp/headers" || {
    echo "::error::GitHub Pages is not serving $path. Check the fallback and origin."
    exit 1
  }
  if [[ "$path" == / ]]; then
    grep -Fq "<!-- release ${GITHUB_SHA:?} -->" "$tmp/body" || {
      echo "::error::The public homepage does not match the expected deployment."
      exit 1
    }
  fi
done
for host in http://rangergasco.com https://www.rangergasco.com; do
  target=$(curl -sS --max-time 20 -o /dev/null -w '%{redirect_url}' "$host/oxygen-nitrous-gauges/?test=1")
  [[ "$target" == 'https://rangergasco.com/oxygen-nitrous-gauges/?test=1' ]]
done
