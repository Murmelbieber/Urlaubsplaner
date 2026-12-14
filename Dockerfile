FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY index.html app.js core.js logic.js countries.js sources.js install.js sw.js style.css seed.json manifest.webmanifest *.png icon.svg paeckliste-offline.html ./
COPY modules ./modules
ENV PORT=8080 NODE_ENV=production
EXPOSE 8080
USER node
HEALTHCHECK CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "server.js"]
