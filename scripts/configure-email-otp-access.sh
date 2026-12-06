#!/usr/bin/env bash
set +x
set -Eeuo pipefail
umask 077

if [[ ${EUID} -ne 0 || $# -gt 1 ]]; then
  echo 'Gebruik sudo veyocast-configure-email-otp-access [production|staging].' >&2
  exit 64
fi
environment=${1:-production}
case ${environment} in production|staging) ;; *) echo 'Onbekende omgeving.' >&2; exit 64 ;; esac
library=/usr/local/lib/veyocast/s320
node=/home/deploy/externals/node24/bin/node
[[ -x ${node} && -f ${library}/capture-email-otp-access.mjs ]] || exit 1
[[ $(findmnt -n -o FSTYPE /run) == tmpfs ]] || { echo '/run is niet vluchtig; er wordt niets opgeslagen.' >&2; exit 1; }
[[ ! -L /run/veyocast-otp ]] || exit 1
install -d -o root -g root -m 700 /run/veyocast-otp
[[ ! -e /run/veyocast-otp/${environment}.json && ! -L /run/veyocast-otp/${environment}.json ]] || {
  echo 'Er staat al een tijdelijke credential. Laat de bestaande poging eerst controleren of intrekken.' >&2
  exit 1
}
exec 3</dev/tty
trap 'unset management_token' EXIT
IFS= read -r -s -u 3 -p "Supabase personal access token voor ${environment} (verborgen, maximaal 6 uur): " management_token
printf '\n' >&2
systemd-run --quiet --collect --unit="veyocast-otp-expiry-${environment}-$(date +%s)" --on-active=6h /usr/bin/find "/run/veyocast-otp/${environment}.json" -maxdepth 0 -type f -user root -mmin +359 -delete
printf '%s\n' "${management_token}" | "${node}" "${library}/capture-email-otp-access.mjs" "${environment}"
