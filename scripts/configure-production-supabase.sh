#!/usr/bin/env bash
set +x
set -Eeuo pipefail
umask 077

if [[ ${EUID} -ne 0 || $# -ne 0 ]]; then
  echo 'Gebruik sudo veyocast-configure-production-supabase zonder argumenten.' >&2
  exit 64
fi

library=/usr/local/lib/veyocast/s319
public_config=/etc/veyocast/s319-production-public.json
node=/home/deploy/externals/node24/bin/node

[[ -x ${node} && -f ${library}/provision-production-supabase.mjs && -f ${public_config} ]] || {
  echo 'De gecontroleerde inrichting is niet volledig aanwezig; er is niets gewijzigd.' >&2
  exit 1
}

exec 3</dev/tty
trap 'unset server_key database_url' EXIT
IFS= read -r -s -u 3 -p 'Nieuwe Supabase secret/service-role key (verborgen): ' server_key
printf '\n' >&2
IFS= read -r -s -u 3 -p 'PostgreSQL-verbindingsstring van hetzelfde project (verborgen): ' database_url
printf '\n' >&2

printf '%s\n%s\n' "${server_key}" "${database_url}" |
  sudo -n -u deploy -- "${node}" "${library}/provision-production-supabase.mjs" "${public_config}"
