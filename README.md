# T-Invest

T-Invest — событийная платформа для проверки учебных стратегий, где решение
получается с учетом доступных на момент принятия решения данных, а исполнение
учитывает задержку, комиссии и ограниченную ликвидность.

## Структура репозитория

- `backend/` — Python backend, миграции Alembic и локальная конфигурация.
- `frontend/` — frontend-приложение.
- `backend/docker-compose.yml` — локальный контейнер PostgreSQL.

## Backend

Требования:

- Python 3.13;
- Poetry;
- Docker с Docker Compose.

Из корня репозитория установите зависимости backend:

```sh
cd backend
poetry install
cp .env.example .env
```

Файл `backend/.env` используется и приложением (`pydantic_settings`), и Docker
Compose при запуске из `backend/`. Если `.env` уже существует и содержит другие
значения, проверьте его параметры перед запуском:

```dotenv
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_DB=tinvest_backtester

DATA_DIR=data
```

Для Compose важно согласовать `POSTGRES_*` в `backend/.env` с параметрами
PostgreSQL. Backend запускается локально и подключается к контейнеру через
`localhost`, поэтому из backend-приложения `POSTGRES_HOST` должен оставаться
`localhost`.

## Локальная база данных

Из `backend/` запустите PostgreSQL:

```sh
docker compose up -d postgres
docker compose ps
```

После успешного запуска примените миграции:

```sh
poetry run alembic upgrade head
```

Остановить PostgreSQL:

```sh
docker compose down
```

Остановить PostgreSQL и удалить named volume:

```sh
docker compose down -v
```

Команды выше предполагают запуск из `backend/`, где находятся Compose-файл и
`backend/.env`.

## Загрузка датасета MOEX ISS

CLI должен запускаться как Python-модуль из `backend/`:

```sh
poetry run python -m scripts.fetch_dataset \
  --tickers SBER GAZP \
  --board TQBR \
  --index-board SNDX \
  --from 2025-01-10 \
  --till 2025-01-17 \
  --timeframe 60 \
  --include-index
```

Для отображения справки:

```sh
poetry run python -m scripts.fetch_dataset --help
```

Скрипт создает CSV-файлы в каталоге конфигурации `DATA_DIR` относительно
рабочего каталога backend и регистрирует успешную выгрузку в PostgreSQL.

## Backend приложения

Из `backend/` backend можно запустить через существующий module entrypoint:

```sh
poetry run python -m src.main
```

## Проверки backend

Из `backend/`:

```sh
poetry run ruff check .
poetry run ruff format --check .
poetry run mypy src
```
