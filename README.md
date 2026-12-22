# T-Invest

T-Invest — событийная платформа для проверки учебных торговых стратегий с
point-in-time данными, задержкой исполнения, комиссиями и ограниченной
ликвидностью.

## Структура репозитория

- `backend/` — асинхронный Python backend, clean-architecture слои и миграции
  Alembic;
- `frontend/` — frontend-приложение;
- `Makefile` — основные команды проекта;
- `backend/docker-compose.yml` — локальный PostgreSQL.

## Требования

- Python 3.13;
- Poetry;
- Docker и Docker Compose;
- Node.js и npm для frontend.

## Быстрый старт backend

Из корня репозитория:

```sh
cd backend
poetry install
cp .env.example .env
docker compose up -d postgres
poetry run alembic upgrade head
```

Из `backend/` backend можно запустить через uvicorn:

```sh
poetry run uvicorn src.main:app --reload --host 0.0.0.0 --port 8000
```

Из корня репозитория тот же запуск доступен через Makefile:

```sh
make backend-run
```

API документация по умолчанию доступна на
`http://localhost:8000/docs`.

## Конфигурация

Основные переменные backend находятся в `backend/.env`:

```dotenv
APP_NAME="T-Invest Backtester"
APP_VERSION="0.1.0"
DEBUG=True

POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=tinvest_backtester

DATA_DIR=data

ACCESS_SECRET="replace-with-a-random-secret"
REFRESH_SECRET="replace-with-another-random-secret"
ACCESS_TTL_MINUTES=15
REFRESH_TTL_DAYS=30
COOKIE_SECURE=False
CORS_ORIGINS=["http://localhost:3000"]
```

`POSTGRES_PORT` должен совпадать с опубликованным Docker Compose портом.
Compose читает переменные из `backend/.env`, поэтому локальный backend и
Compose должны использовать одинаковые PostgreSQL credentials.

Для генерации независимых JWT-секретов:

```sh
poetry run python -c "import secrets; print(secrets.token_urlsafe(48))"
poetry run python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Команды нужно выполнить отдельно. Не коммитьте реальные секреты в git.

Для production обязательно используйте отдельные случайные access/refresh
секреты и установите `COOKIE_SECURE=True` для HTTPS.

## PostgreSQL и миграции

Из `backend/`:

```sh
docker compose up -d postgres
docker compose ps
poetry run alembic upgrade head
```

Создать новую миграцию после изменения SQLAlchemy-моделей:

```sh
poetry run alembic revision --autogenerate -m "describe schema change"
```

Остановить PostgreSQL:

```sh
docker compose down
```

Для удаления локального PostgreSQL volume:

```sh
docker compose down -v
```

## JWT-аутентификация

Backend содержит auth-сценарии и ручки:

- `POST /auth/register`;
- `POST /auth/login`;
- `POST /auth/refresh`;
- `POST /auth/logout`;
- `GET /auth/me`.

Refresh-токен передается HttpOnly cookie. Access-токен передается в
`Authorization: Bearer ...`.

## Загрузка датасета MOEX ISS

Из `backend/`:

```sh
poetry run python -m scripts.fetch_dataset \
  --tickers SBER GAZP \
  --board TQBR \
  --index-board SNDX \
  --from 2024-01-10 \
  --till 2024-01-17 \
  --timeframe 60 \
  --include-index
```

Справка по параметрам:

```sh
poetry run python -m scripts.fetch_dataset --help
```

Скрипт создает CSV-файлы в `DATA_DIR` относительно рабочего каталога backend
и регистрирует успешную выгрузку в PostgreSQL.

## Проверки backend

Из `backend/`:

```sh
poetry run ruff check .
poetry run ruff format --check .
poetry run mypy src
```

Через Makefile из корня репозитория:

```sh
make backend-lint
make backend-fmt
make backend-mypy
make backend-run
```
