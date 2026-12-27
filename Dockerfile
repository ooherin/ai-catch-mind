FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build
RUN pnpm --filter @ai-catch-mind/server deploy --prod --legacy /out

FROM node:24-slim
WORKDIR /app/apps/server
ENV NODE_ENV=production
COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /app/apps/server/dist ./dist
COPY --from=build /app/apps/web/dist ../web/dist
USER node
EXPOSE 3000
CMD ["node", "dist/index.js"]
