#!/bin/sh
# Rebuilds overlay/src/components/gmcnav/nav.css from the nav's Tailwind classes. Run from anywhere after
# changing the classes in overlay/src/components/gmcnav/*.tsx. GMC-B itself has no Tailwind (GMC-V2's lockfile
# is used as is), so the CSS is compiled here, scoped to .gmcnav, and committed.
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d)
npm i -s --prefix "$tmp" --no-audit --no-fund tailwindcss@4.3.3 @tailwindcss/cli@4.3.3 >/dev/null
{ cat head.css; cat "$tmp/node_modules/tailwindcss/preflight.css"; printf '\n  }\n}\n'; } > input.css
NODE_PATH="$tmp/node_modules" "$tmp/node_modules/.bin/tailwindcss" -i input.css -o "$tmp/out.css"
{ echo "/* Generated from the nav's Tailwind classes (tools/nav/build-css.sh on GMC-B main). Do not edit by hand. */"
  sed -e 's/^  :root, :host {$/  .gmcnav {/' "$tmp/out.css"; } > ../../overlay/src/components/gmcnav/nav.css
rm -rf "$tmp" input.css
echo "wrote overlay/src/components/gmcnav/nav.css"
