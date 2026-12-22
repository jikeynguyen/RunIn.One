FROM node:22-alpine
WORKDIR /srv
COPY package.json server.mjs ./
USER node
EXPOSE 8200
CMD ["node", "server.mjs"]
