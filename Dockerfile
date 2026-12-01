# Blocks Release build: the Next.js standalone server on port 8080. Release passes `ci_build=<environment>`.
# The site is private: every request needs a Blocks IAM sign-in (src/proxy.ts, src/lib/auth.ts).

FROM node:24-alpine AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@11.1.3 --activate
# The whole repo first: the postinstall script (scripts/copy-decoders.mjs) needs scripts/ and public/.
COPY . .
RUN pnpm install --frozen-lockfile
ARG ci_build=dev
ENV NEXT_TELEMETRY_DISABLED=1
RUN NODE_OPTIONS="--max-old-space-size=4096" pnpm build

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=8080 \
    HOSTNAME=0.0.0.0

# Sign-in (server only; see src/lib/auth.ts). Values come from the repo's Release secret set, which Release passes as
# build args; they are copied into the runtime environment in this stage only, so the build never sees them.
# Without them the site answers 503 instead of serving anything (it fails closed).
ARG OIDC_ISSUER
ARG OIDC_CLIENT_ID
ARG OIDC_CLIENT_SECRET
ARG SESSION_SECRET
ARG APP_ORIGIN
ENV OIDC_ISSUER=${OIDC_ISSUER} \
    OIDC_CLIENT_ID=${OIDC_CLIENT_ID} \
    OIDC_CLIENT_SECRET=${OIDC_CLIENT_SECRET} \
    SESSION_SECRET=${SESSION_SECRET} \
    APP_ORIGIN=${APP_ORIGIN}

RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 8080
CMD ["node", "server.js"]
