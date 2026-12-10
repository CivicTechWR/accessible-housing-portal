FROM node:26.12.1-slim

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .

# The build fixes which directory under sites/ the app uses. A platform that builds from this
# file passes a variable to the build only when the file declares it.
ARG SITE
ENV SITE=${SITE}
RUN npm run build

# Next.js writes image and incremental caches into its build directory.
RUN mkdir -p .next/cache && chown -R node:node .next

ENV NODE_ENV=production
ENV PORT=3100

EXPOSE 3100

USER node

CMD ["sh", "-c", "npm run start -- --hostname 0.0.0.0 --port ${PORT}"]
