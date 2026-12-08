FROM node:20-alpine

RUN apk add --no-cache iputils

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src
COPY public ./public

EXPOSE 3020

CMD ["node", "src/server.js"]
