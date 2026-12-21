#!/usr/bin/env bash
# Tests the key gate in the real nginx image (needs Docker; GMC-B's "Gate test" workflow runs it):
#   bash gate/test.sh
# It builds the site image's last stage (this repo's own Dockerfile and nginx.conf) around a stand-in site whose
# every file carries the word SITE-SECRET, with a throwaway key made for the run, then tries to get that word
# without the key in every way it can think of, and checks the site is whole once the key is in.
# The real key.json is put back at the end; the real passkey is never needed here.
set -euo pipefail
cd "$(dirname "$0")/.."

WORK=$(mktemp -d)
cp gate/key.json "$WORK/key.json"
NAME=gmc-gate-test-$$
cleanup() {
  docker rm -f "$NAME" >/dev/null 2>&1 || true
  cp "$WORK/key.json" gate/key.json
  rm -rf "$WORK" gate/.test-site Dockerfile.gate-test
}
trap cleanup EXIT

KEY="Test-$(openssl rand -hex 6)"
printf '%s\n' "$KEY" | node gate/set-key.mjs 2>/dev/null

SITE=gate/.test-site
rm -rf $SITE && mkdir -p $SITE/_next/static $SITE/images $SITE/landmarks $SITE/video
for f in index invest calm 404; do echo "<html>SITE-SECRET $f</html>" >$SITE/$f.html; done
echo "SITE-SECRET js" >$SITE/_next/static/app.js
echo "SITE-SECRET image" >$SITE/images/king.png
echo "SITE-SECRET film" >$SITE/video/hero.mp4
echo "<html>SITE-SECRET map</html>" >$SITE/landmarks/index.html

# the real Dockerfile's last stage, with the stand-in site in place of the built one
sed -n '/^FROM nginxinc/,$p' Dockerfile |
  sed 's#^COPY --from=builder /app/out /usr/share/nginx/html#COPY gate/.test-site /usr/share/nginx/html#' >Dockerfile.gate-test
grep -q 'COPY gate/.test-site' Dockerfile.gate-test || { echo "the Dockerfile's site COPY line has changed: update gate/test.sh"; exit 1; }
docker build -q -f Dockerfile.gate-test -t "$NAME" . >/dev/null
docker run -d --name "$NAME" -p 127.0.0.1:18080:8080 "$NAME" >/dev/null
B=http://127.0.0.1:18080
for _ in $(seq 1 40); do curl -fs -o /dev/null $B/ && break; sleep 0.25; done
docker ps --filter "name=$NAME" --format '{{.Status}}' | grep -q Up || { docker logs "$NAME"; echo "nginx did not start"; exit 1; }

n=0
fail() { echo "FAIL: $*"; docker logs "$NAME" 2>&1 | tail -15; exit 1; }
pass() { n=$((n + 1)); }
# closed <what> <curl args...>: the answer must be the key screen and must not carry the site
closed() {
  local what=$1; shift
  local out; out=$(curl -s --path-as-is -i "$@")
  grep -q "SITE-SECRET" <<<"$out" && fail "$what: the site came through"
  grep -q "Enter GMC" <<<"$out" || fail "$what: no key screen"
  pass
}

# ── Without the key: only the key screen, whatever is asked for ──
for path in / /invest /invest.html /calm /calm/ /index.html /404.html /nope /landmarks/ /landmarks/index.html \
  /_next/static/app.js /images/king.png /video/hero.mp4 /__gate.html \
  // //invest /./invest /%2e/invest /invest%2ehtml /INVEST /_next/static/../../index.html /__gate/../index.html \
  /__gate/..%2findex.html /__key/../index.html '/?key=1' '/invest?gate_ok=1'; do
  closed "GET $path" "$B$path"
done
closed "a made-up cookie" -b "gmc_key=1" $B/
closed "a cookie of the right length" -b "gmc_key=$(printf 'a%.0s' $(seq 1 64))" $B/invest
closed "the public hash as the cookie" -b "gmc_key=$(node -p "require('./gate/key.json').cookieHash")" $B/
closed "the verifier as the cookie" -b "gmc_key=$(node -p "require('./gate/key.json').verifier")" $B/
closed "a header saying it is allowed" -H "X-Gate-Ok: 1" -H "Gate-Ok: 1" $B/
closed "POST to a page" -X POST -d "x" $B/invest
[ "$(curl -s -o /dev/null -w '%{http_code}' $B/)" = 200 ] || fail "the key screen is not a 200 (the host's health check needs it)"; pass
[ "$(curl -s -o /dev/null -w '%{http_code}' -I $B/)" = 200 ] || fail "HEAD / is not a 200"; pass
curl -s -I $B/ | grep -qi "cache-control: no-store" || fail "the key screen may be stored"; pass
curl -s -I $B/ | grep -qi "x-robots-tag: noindex" || fail "the key screen may be indexed"; pass
[ "$(curl -s -o /dev/null -w '%{http_code}' $B/__gate/logo.png)" = 200 ] || fail "the key screen's logo is not served"; pass
[ "$(curl -s -o /dev/null -w '%{http_code}' $B/__gate/belleza.ttf)" = 200 ] || fail "the key screen's font is not served"; pass
curl -s $B/__gate/key.json $B/__gate/gate.js $B/key.json $B/gate.js | grep -q '"verifier"' && fail "the key file is served"; pass

# ── Entering the key ──
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
[ "$(code -X POST --data-raw 'wrong-key' $B/__key)" = 403 ] || fail "a wrong key is not refused"; pass
[ "$(code $B/__key)" = 405 ] || fail "GET /__key"; pass
[ "$(code -X POST $B/__key)" = 403 ] || fail "an empty key is not refused"; pass
HEAD=$(curl -s -i -X POST --data-raw "$KEY" $B/__key)
grep -q "^HTTP/1.1 204" <<<"$HEAD" || fail "the right key is refused: $(head -1 <<<"$HEAD")"; pass
COOKIE=$(grep -i '^set-cookie:' <<<"$HEAD" | sed -E 's/^[^:]*: (gmc_key=[0-9a-f]{64});.*/\1/')
[[ $COOKIE =~ ^gmc_key=[0-9a-f]{64}$ ]] || fail "no cookie"; pass
grep -qi 'set-cookie:.*HttpOnly; Secure; SameSite=Lax' <<<"$HEAD" || fail "the cookie's flags"; pass

# ── With the key: the whole site, as before the gate ──
open() { curl -s -i -b "$COOKIE" "$B$1"; }
open / | grep -q "SITE-SECRET index" || fail "/ with the key"; pass
open /invest | grep -q "SITE-SECRET invest" || fail "/invest with the key"; pass
open /landmarks/ | grep -q "SITE-SECRET map" || fail "/landmarks/ with the key"; pass
open /images/king.png | grep -q "SITE-SECRET image" || fail "an image with the key"; pass
open /_next/static/app.js | grep -qi "cache-control: private, max-age=31536000, immutable" || fail "the build files' cache"; pass
open /video/hero.mp4 | grep -qi "cache-control: private, max-age=600, stale-while-revalidate" || fail "the media cache"; pass
open / | grep -qi "cache-control: no-cache" || fail "the pages' cache"; pass
open /calm/ | grep -q "^HTTP/1.1 301" || fail "/calm/ no longer goes to /calm"; pass
open /nope | grep -q "^HTTP/1.1 404" || fail "a missing page is not a 404"; pass
open /nope | grep -q "SITE-SECRET 404" || fail "the 404 page"; pass
closed "the cookie with one digit changed" -b "${COOKIE%?}$([ "${COOKIE: -1}" = 0 ] && echo 1 || echo 0)" $B/

# ── Guessing: tries are limited ──
limited=0
for _ in $(seq 1 14); do [ "$(code -X POST --data-raw 'guess' $B/__key)" = 429 ] && limited=$((limited + 1)); done
[ $limited -ge 5 ] || fail "guessing is not slowed down ($limited of 14 refused)"; pass
open /invest | grep -q "SITE-SECRET invest" || fail "someone already in is locked out by another's guessing"; pass

echo "gate: $n checks passed in the real nginx image"
