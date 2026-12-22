FROM node:26.12.1-slim

WORKDIR /app

COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .

# The build fixes which directory under sites/ the app uses. A platform that builds from this
# file passes a variable to the build only when the file declares it.
ARG SITE
ENV SITE=${SITE}
# One RUN, because each instruction adds a layer that keeps every file it wrote. A separate chown
# would store .next twice, and the build cache would stay in the image after a later rm. The
# running server writes its image and incremental caches into the empty .next/cache.
RUN npm run build \
  && rm -rf .next/cache \
  && mkdir -p .next/cache \
  && chown -R node:node .next

ENV NODE_ENV=production
ENV PORT=3100

EXPOSE 3100

USER node

CMD ["sh", "-c", "npm run start -- --hostname 0.0.0.0 --port ${PORT}"]
