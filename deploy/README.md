# Отчет по практическому занятию: Репетиция деплоя проекта «Булка»

## 1. Схема архитектуры проекта

![Схема архитектуры](screenshots/scheme.png)

## 2. Таблица сервисов

| Название сервиса | Технология                       | Внутренний порт | Продакшен-сервер |
| :--------------- | :------------------------------- | :-------------- | :--------------- |
| `app`            | Node.js (Express) + React (Vite) | 3000            | `node server.js` |
| `nginx`          | Nginx                            | 80, 443         | -                |

_Примечание: База данных SQLite не является отдельным сервисом/контейнером, а работает внутри сервиса `app` и сохраняется в Docker Volume (`db_data`)._

## 3. Переменные окружения и секреты (только имена)

**Бэкенд (файл `.env`):**

- `PORT`
- `NODE_ENV`
- `CLIENT_URL`
- `JWT_SECRET`
- `DB_PATH`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `YOOKASSA_SHOP_ID`, `YOOKASSA_SECRET_KEY`

**Фронтенд (сборка Vite):**

- `VITE_YMAPS_APIKEY`
- `VITE_GEOCODE_APIKEY`
- `VITE_GOOGLE_CLIENT_ID`

## 4. Команды для запуска и остановки проекта

Запуск проекта (сборка образов и старт в фоновом режиме):

```bash
docker compose up --build -d
```

Остановка проекта
:

```bash
docker compose down
```

## 5. Скриншоты работы

### 5.1. Вывод команды `docker compose ps`

![docker compose ps](screenshots/docker-ps.png)

### 5.2. Страница проекта по адресу https://bulka.localhost.ru с замочком

![Сайт с HTTPS](screenshots/site.png)

### 5.3. Вкладка Network с запросом к API и заголовками ответа

![Network](screenshots/network.png)

### 5.4. Список контейнеров в Docker Desktop

![Docker Desktop](screenshots/docker-desktop.png)

## 6. Ошибки, возникшие при выполнении работы, и способы их устранения

1. **Ошибка `SQLITE_CANTOPEN` / `SQLITE_READONLY` (Docker + Windows):**
   _Причина:_ при монтировании папки Windows в контейнер Docker права на папку отдавались пользователю `root`, а приложение работало от `node`.
   _Решение:_ заменили монтирование папки (`./data`) на Docker Volume (`db_data`), а также добавили `user: "node"` в `docker-compose.yml`.

2. **Ошибка `Missing required parameter: client_id` (Google OAuth):**
   _Причина:_ Vite не передавал переменную `VITE_GOOGLE_CLIENT_ID` на этапе сборки образа.
   _Решение:_ добавили `ARG` и `ENV` в `Dockerfile` на этапе `client-build`, а в `docker-compose.yml` передали аргументы через блок `build: args`.

3. **Ошибка `NET::ERR_CERT_COMMON_NAME_INVALID` (HTTPS):**
   _Причина:_ сертификат `mkcert` был сгенерирован с опечаткой в домене.
   _Решение:_ пересоздали сертификат командой `mkcert` с правильным доменом `bulka.localhost.ru` и перезапустили Nginx.

## 7. Что нужно изменить для публикации на реальном сервере?

1. **Арендовать VPS** (например, на Timeweb, Beget или Яндекс.Облако).
2. **Купить реальный домен** (например, `bulka.ru`) и настроить DNS-записи (A-запись на IP сервера).
3. **Получить настоящий SSL-сертификат** от Let's Encrypt (например, через утилиту Certbot) вместо самоподписанного `mkcert`.
4. **Настроить Continuous Deployment (CD):** добавить в GitHub Actions шаг, который по SSH будет заходить на сервер и обновлять контейнеры (`docker compose pull` и `docker compose up -d`).
5. **Настроить резервное копирование** базы данных SQLite на случай сбоя сервера.

## 8. Дополнительное задание: CI/CD (GitHub Actions)

Настроен workflow, который при каждом пуше в ветку `main` проверяет код линтером и собирает Docker-образ.

![GitHub Actions](screenshots/github-actions.png)
