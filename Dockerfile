FROM node:20-alpine

WORKDIR /usr/src/app

COPY package.json package-lock.json* ./
RUN npm install --production

COPY tsconfig.json .
COPY .env.example .env
COPY src ./src
COPY docs ./docs

RUN npm run build

EXPOSE 4000

CMD ["node", "dist/index.js"]
