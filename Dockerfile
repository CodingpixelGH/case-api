# Dockerfile
FROM node:20-alpine AS builder
WORKDIR /usr/src/app

# install build tools
RUN apk add --no-cache python3 make g++ bash

# copy package files
COPY package*.json ./
RUN npm ci

# copy source
COPY . .

# build
RUN npm run build

# production image
FROM node:20-alpine AS runner
WORKDIR /usr/src/app

# create non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

# copy built files and node_modules
COPY --from=builder --chown=appuser:appgroup /usr/src/app/node_modules ./node_modules
COPY --from=builder --chown=appuser:appgroup /usr/src/app/dist ./dist
COPY --from=builder --chown=appuser:appgroup /usr/src/app/package*.json ./

# ensure migrations folder is writable
RUN mkdir -p ./dist/migrations && chown appuser:appgroup ./dist/migrations

# expose port
ENV PORT=5621
EXPOSE ${PORT}

# production env
ENV NODE_ENV=production

CMD ["node", "dist/main.js"]
