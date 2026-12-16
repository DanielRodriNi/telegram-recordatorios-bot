FROM node:20-alpine
# Alpine no trae datos de zonas horarias: sin esto, TZ=Europe/Madrid se ignora y todo va en UTC.
RUN apk add --no-cache tzdata
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY src ./src
VOLUME ["/app/data"]
CMD ["node", "src/index.js"]
