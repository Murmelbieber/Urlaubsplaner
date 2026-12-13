FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY docs ./docs
ENV PORT=8080 NODE_ENV=production
EXPOSE 8080
USER node
HEALTHCHECK CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "server.js"]
