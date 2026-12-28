# Bun runs the TypeScript sources. There are no runtime packages to install.
FROM oven/bun:1.4.5-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
ENV DATABASE=/data/guestbook.db
USER 1000:1000
EXPOSE 8080
CMD ["bun", "src/server.ts"]
