FROM node:22-alpine

WORKDIR /app

# Copy application source (zero external npm runtime dependencies required)
COPY package.json server.js ./
COPY src ./src
COPY public ./public

ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health >/dev/null || exit 1

USER node

CMD ["node", "server.js"]
