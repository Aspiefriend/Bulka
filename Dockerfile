# ---------- Stage 1: Сборка фронтенда ----------
FROM node:24-slim AS client-build

# Устанавливаем рабочую директорию внутри контейнера
WORKDIR /app/client

# Копируем файлы зависимостей фронтенда (из папки client/ на хосте)
COPY client/package*.json ./

# Устанавливаем ВСЕ зависимости (dev тоже нужны для сборки Vite!)
RUN npm ci 

# Копируем исходный код фронтенда
COPY client/ ./

# Передаем переменные окружения для Vite
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_YMAPS_APIKEY
ARG VITE_GEOCODE_APIKEY
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
ENV VITE_YMAPS_APIKEY=$VITE_YMAPS_APIKEY
ENV VITE_GEOCODE_APIKEY=$VITE_GEOCODE_APIKEY

# Собираем проект
RUN npm run build


# ---------- Stage 2: Финальный образ бэкенда ----------
FROM node:24-slim

WORKDIR /app

# Копируем package.json бэкенда (лежит в корне проекта)
COPY package*.json ./

# Ставим только production-зависимости бэкенда
RUN npm ci --omit=dev

# Копируем исходный код бэкенда (server.js, db/, routes/ и т.д.)
COPY . .

# Копируем собранную папку dist из первой стадии в папку client/
COPY --from=client-build /app/client/dist ./client/dist

# Переменные окружения для сервера
ENV PORT=3000
ENV NODE_ENV=production

EXPOSE 3000

USER node

# Запуск сервера
CMD ["node", "server.js"]