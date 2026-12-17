FROM node:22-alpine
RUN apk add --no-cache tzdata
ENV NODE_ENV=production TZ=America/La_Paz PUERTO=3000
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src ./src
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- http://127.0.0.1:3000/api/salud >/dev/null || exit 1
CMD ["node", "src/servidor.js"]
