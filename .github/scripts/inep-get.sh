#!/usr/bin/env bash
# Download a file from download.inep.gov.br: inep-get.sh URL OUTPUT
#
# The INEP server does not send its intermediate certificate (RNP ICPEdu), so
# curl cannot build the chain. This fetches the missing certificate from the
# address the server's own certificate names (AIA "CA Issuers") and verifies
# against the system roots plus it. Verification is never turned off.
set -euo pipefail
url="$1"; out="$2"; host=download.inep.gov.br; tmp="${RUNNER_TEMP:-/tmp}"
if [ ! -f "$tmp/inep-bundle.pem" ]; then
  for try in 1 2 3 4 5 6; do
    openssl s_client -connect "$host:443" -servername "$host" </dev/null 2>/dev/null \
      | openssl x509 > "$tmp/inep-leaf.pem" 2>/dev/null && break
    echo "conexão recusada ($try), tentando de novo"; sleep 10
  done
  aia=$(openssl x509 -in "$tmp/inep-leaf.pem" -noout -ext authorityInfoAccess | sed -n 's/.*CA Issuers - URI:\(.*\)/\1/p' | head -1)
  echo "Intermediário: $aia"
  curl -fsSL --retry 3 -o "$tmp/inep-inter.crt" "$aia"
  openssl x509 -inform DER -in "$tmp/inep-inter.crt" -out "$tmp/inep-inter.pem" 2>/dev/null || cp "$tmp/inep-inter.crt" "$tmp/inep-inter.pem"
  cat /etc/ssl/certs/ca-certificates.crt "$tmp/inep-inter.pem" > "$tmp/inep-bundle.pem"
fi
curl -fsSL --cacert "$tmp/inep-bundle.pem" --retry 6 --retry-all-errors --retry-delay 10 -o "$out" "$url"
ls -lh "$out"
