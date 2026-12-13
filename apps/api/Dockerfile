FROM node:24-alpine AS build
WORKDIR /workspace
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api apps/api
COPY apps/web/package.json apps/web/package.json
COPY observability observability
RUN pnpm install --frozen-lockfile
RUN pnpm --filter '@jupiter/api...' build

FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /workspace/apps/api
# Retain the workspace layout so pnpm dependency and workspace links resolve.
COPY --from=build /workspace/node_modules /workspace/node_modules
COPY --from=build /workspace/observability /workspace/observability
COPY --from=build /workspace/apps/api/node_modules ./node_modules
COPY --from=build /workspace/apps/api/dist ./dist
EXPOSE 3000
CMD ["node", "dist/main.js"]
