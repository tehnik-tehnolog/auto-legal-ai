<div align="center">

# Legal RAG Assistant & Regulatory Explorer

**Hybrid Legal AI Assistant & Knowledge Base Explorer for Automotive Leasing, Civil/Tax/Traffic Law, and Supreme Court Case Law**

[English](#english) · [Русский](#russian)

[![TypeScript](https://img.shields.io/badge/TypeScript-React%2019%20%2B%20Express-3178C6?style=flat-square&logo=typescript&logoColor=white)](#english)
[![Python](https://img.shields.io/badge/Python-RAG%20%26%20Collectors-3776AB?style=flat-square&logo=python&logoColor=white)](#english)
[![Gemini](https://img.shields.io/badge/LLM-Google%20Gemini%20API-4285F4?style=flat-square&logo=googlegemini&logoColor=white)](#english)
[![OpenShift](https://img.shields.io/badge/Deploy-Red%20Hat%20OpenShift-EE0000?style=flat-square&logo=redhatopenshift&logoColor=white)](#english)
[![Hugging Face Bucket](https://img.shields.io/badge/Storage-HF%20Bucket%20(S3)-FFD21E?style=flat-square&logo=huggingface&logoColor=black)](#english)
[![Supabase](https://img.shields.io/badge/DB-Supabase%20PostgreSQL-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](#english)

</div>

---

<a id="english"></a>

> Language: **English** | [Переключить на русский](#russian)

## Overview

**Legal RAG Assistant** is a full-stack web application and modular data collection and indexing pipeline for legal tasks in the Russian Federation. The system is designed to handle a wide range of legal queries (with a focus on the automotive industry).

It combines:
1. **A two-stage Hybrid RAG engine** powered by Google Gemini API, morphological Russian BM25 (`pymorphy3` / Russian Snowball stemmer), optional ChromaDB dense vectors (`BAAI/bge-m3`), and two-stage Cross-Encoder reranking (`BAAI/bge-reranker-v2-m3`).
2. **A React 19 + Tailwind CSS SPA** served alongside an **Express (Node.js) API** as a unified service—featuring asynchronous job execution, a side-by-side **Source Inspector**, document attachment parsing (`PDF`, `DOCX`, `TXT`), light/dark themes, and built-in **Regulatory Code** and **Traffic Rules (PDD)** explorers.
3. **Stateless Cloud Persistence** designed for **Red Hat OpenShift** arbitrary non-root containers using **Supabase (PostgreSQL)** for user profiles/chat history and **Hugging Face Bucket (`ML-Khan/auto-legal-ai`, S3-compatible)** for knowledge base hydration and user attachments.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (React 19 + Vite + Tailwind CSS)"]
        Auth["AuthGate (Email + Name / Guest / Device Token)"]
        Chat["ChatView + File Uploader"]
        Inspector["SourceInspector (10 / 5 Citations + Relevance Scores)"]
        Explorers["LegalExplorerView & PddExplorerView"]
    end

    subgraph Server["Unified Runtime (Express + Node.js on Red Hat OpenShift)"]
        API["REST API (/api/chat/ask, /api/kb/*, /api/auth/*, /healthz)"]
        RAG["server/ragEngine.ts (BM25 + RRF + Query Router + Fallback)"]
        Extractor["server/fileExtractor.ts (PDF / DOCX / TXT)"]
        HFSync["server/hfStorage.ts (Multi-Prefix HF Bucket Sync & Presigned URLs)"]
        DB["server/db.ts (Supabase PG + /tmp Local Fallback)"]
    end

    subgraph External["Cloud & AI Services"]
        Gemini["Google Gemini API (Topic Expansion + Synthesis)"]
        HF[("Hugging Face Bucket<br/>ML-Khan/auto-legal-ai<br/>root/ or data/ or kb/ + attachments/")]
        PG[("Supabase PostgreSQL<br/>rag_users, rag_chats, rag_messages, rag_documents")]
    end

    subgraph Offline["Offline Ingest & Indexing (Python)"]
        Collectors["rag_collectors (Playwright, BeautifulSoup, pypdf)"]
        Chunker["rag_pipeline/chunker.py (Parent-Document Small-to-Big)"]
        Indexer["rag_pipeline/indexer.py (ChromaDB + Serialized BM25)"]
    end

    Auth --> API
    Chat --> API
    Explorers --> API
    Chat --> Inspector

    API --> Extractor
    API --> RAG
    API --> DB
    API --> HFSync

    RAG -->|Stage 1 & 2| Gemini
    HFSync <-->|Startup Sync & Uploads| HF
    DB <--> PG

    Collectors --> Chunker --> Indexer
    Indexer -->|hf sync / Upload Pre-Indexed KB| HF
```

### Two-Stage Retrieval Strategy
- **Gemini Available (10 Sources):** `QueryRouter` selects target domain collections -> Stage 1 retrieves **5 baseline sources** -> Gemini extracts **2–6 legal search sub-topics** -> Stage 2 gathers up to **~40 candidates**, reranks them, and selects **5 complementary sources** -> **10 primary sources** total.
- **Gemini Unavailable Fallback (5 Sources):** Automatically caps retrieval at **5 baseline sources** and generates a structured deterministic extractive summary without failing the user request.

---

## Project Structure

```text
auto-legal-ai/
├── server.ts                    # Express entrypoint, API routes, HF Bucket sync on startup
├── server/                      # Server-side logic (Node.js)
│   ├── config.ts
│   ├── hfStorage.ts
│   ├── db.ts
│   ├── ragEngine.ts
│   ├── russianStemmer.ts
│   └── fileExtractor.ts
├── src/                         # Frontend (React 19)
│   ├── App.tsx
│   └── components/
│       ├── ChatView
│       ├── Sidebar
│       ├── SourceInspector
│       ├── LegalExplorerView
│       └── PddExplorerView
├── rag_pipeline/                # Offline indexing (Python)
│   ├── config.py
│   ├── chunker.py
│   ├── indexer.py
│   ├── retriever.py
│   ├── generator.py
│   └── hf_storage.py
├── rag_collectors/              # Data collectors (Python)
│   ├── runner.py
│   ├── config/settings.py
│   └── collectors/
│       ├── gk_nk_laws
│       ├── vsrf_court
│       ├── pdd
│       └── auto_news
├── ui/                          # Light/dark theme icons
├── data/                        # Synced from HF Bucket ML-Khan/auto-legal-ai
│   ├── legal/
│   ├── pdd/
│   ├── court/
│   ├── news/
│   └── chroma/
├── requirements.txt             # Server runtime (serving pre-indexed KB)
└── requirements-ingest.txt      # Data collection & indexing
```

---

## Key Features

- **Hybrid Search & Reranking:** Combines morphological BM25 (lemmatization via `pymorphy3` / Snowball stemmer), ChromaDB dense vector search (`BAAI/bge-m3`), Reciprocal Rank Fusion (RRF), Metadata Priority Boosting, and a two-stage Heuristic -> Cross-Encoder reranker (`BAAI/bge-reranker-v2-m3`).
- **Parent-Document (Small-to-Big) Chunking:** Indexes ~20,000 statutory articles (Civil Code, Tax Code, Administrative Code, Leasing/OSAGO laws), PDD chapters, and Supreme Court rulings as focused semantic chunks while preserving complete parent articles for viewing.
- **Interactive Regulatory & PDD Explorers:**
  - Filter codes by statute (`ГК РФ`, `НК РФ`, `КоАП РФ`, federal laws) with dynamic dependent topic categories.
  - Browse structured Traffic Rules (PDD RF) chapters with instant keyword highlighting and direct deep-linking (`?doc=...`, `?pdd=...`).
- **Asynchronous RAG Chat & Document Analysis:** Non-blocking job polling, `PDF`/`DOCX`/`TXT` attachment parsing (with Cyrillic filename normalization and Hugging Face Bucket presigned links), persistent chat threads (pin/rename/delete), and device auto-login plus Guest mode.
- **OpenShift-Ready Architecture:**
  - Respects OpenShift arbitrary non-root UIDs by probing `./data`, `./data/chats`, and `./logs` and transparently falling back to `/tmp/legal-rag-*` when container directories are read-only.
  - Resilient Hugging Face Bucket (`ML-Khan/auto-legal-ai`) S3 sync supporting root subdirectories (`legal/`, `pdd/`, `court/`, `news/`, `cars/`, `chroma/`), `data/`, or `kb/`, configured with path-style addressing (`https://ml-khan.s3.hf.co`, `us-east-1`) and `WHEN_REQUIRED` checksum compatibility.

---

## Python Dependencies Split

Dependencies are intentionally separated so production inference containers stay lean while offline scrapers/indexers remain self-contained:

| File | Purpose | Includes |
|---|---|---|
| `requirements.txt` | **Server Runtime** (serving pre-indexed KB files) | `google-genai`, `pymorphy3`, `chromadb`, `sentence-transformers`, `pypdf`, `python-docx`, `psycopg2-binary`, `boto3` |
| `requirements-ingest.txt` | **Data Collection & Indexing** (offline/worker pipeline) | `-r rag_collectors/requirements.txt` + `pandas`, `chromadb`, `sentence-transformers`, `pymorphy3`, `boto3`, `pyyaml` |
| `rag_collectors/requirements.txt` | **Standalone Scrapers** | `playwright`, `requests`, `beautifulsoup4`, `pypdf`, `pyyaml`, `lxml` |

---

## Deployment on Red Hat OpenShift

### 1. Environment Variables

Configure these variables in your OpenShift `Deployment` / `Secret` / `ConfigMap` (see `.env.example`):

```bash
# Runtime
PORT=8080
NODE_ENV=production
# Optional explicit writable directory (auto-falls back to /tmp/legal-rag-data if omitted/read-only)
RAG_DATA_DIR=/tmp/legal-rag-data

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key
LLM_MODEL_NAME=gemini-4-hydrogen

# Supabase / PostgreSQL
HOST=aws-1-eu-north-1.pooler.supabase.com
DB_PORT=6543
SUPABASE_USER=postgres.your_project_ref
PASSWORD=your_db_password
DB_NAME=postgres

# Hugging Face Bucket Storage (ML-Khan/auto-legal-ai, S3-Compatible)
AWS_ACCESS_KEY_ID=your_hf_s3_access_key_id
AWS_SECRET_ACCESS_KEY=your_hf_s3_secret_access_key
HF_S3_ENDPOINT=https://ml-khan.s3.hf.co
HF_BUCKET_NAME=auto-legal-ai
HF_REGION=us-east-1
# Optional: force KB re-sync on every pod startup
HF_AUTO_SYNC=false
```

### 2. Hugging Face Bucket Sync Checklist (OpenShift)

If the app starts on OpenShift and Gemini responds, **but the knowledge base count shows `0`**:
1. **Provide S3 credentials:** Set `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` in your OpenShift `Secret`. Defaults target bucket `ML-Khan/auto-legal-ai` (`HF_S3_ENDPOINT=https://ml-khan.s3.hf.co`, `HF_BUCKET_NAME=auto-legal-ai`, `HF_REGION=us-east-1`).
2. **Writable storage on non-root OpenShift pods:** OpenShift runs containers with a random UID. The server automatically falls back to `/tmp/legal-rag-data` if `./data` is not writable (or mount an `emptyDir` / PVC at `/tmp/legal-rag-data` or set `RAG_DATA_DIR`).
3. **Bucket key layout:** `syncKbFromHf` scans bucket root (`legal/`, `pdd/`, `court/`, `news/`, `cars/`, `chroma/`, matching `hf sync ./data hf://buckets/ML-Khan/auto-legal-ai`) first, then `data/`, then `kb/`.
4. **Verify live diagnostics:** Inspect `GET /healthz` or `GET /api/health` to view `hfSync` (`bucketId`, `bucket`, `endpoint`, `dataDir`, `prefixUsed`, `found`, `downloaded`, `errors`, `lastError`) and trigger a manual re-sync anytime via `POST /api/kb/sync`.

### 3. Build & Start Commands

```bash
npm ci
npm run build
npm run start
```

Health probes for OpenShift `readinessProbe` / `livenessProbe`:
- `GET /healthz` (HTTP 200 JSON)
- `GET /api/health` (HTTP 200 JSON)

---

## Local Development & KB Preparation

### Run the Web Application (Node.js + React)

```bash
npm install
cp .env.example .env
# Populate GEMINI_API_KEY, Supabase, and Hugging Face Bucket S3 credentials in .env
npm run dev
```

Open `http://localhost:3000`.

### Collect Data, Build Indices, and Sync to Hugging Face Bucket (`ML-Khan/auto-legal-ai`)

```bash
# 1. Install ingest & indexing dependencies
pip install -r requirements-ingest.txt
playwright install chromium

# 2. Check collector status or run data collection
python rag_collectors/runner.py --status
python rag_collectors/runner.py --collector all

# 3. Build hierarchical ParentStore, ChromaDB vectors, and serialized BM25 indices
python reindex_rag.py

# 4. Sync pre-indexed KB (data/{legal,pdd,court,news,cars,chroma}) to Hugging Face Bucket
hf sync ./data hf://buckets/ML-Khan/auto-legal-ai
# Or upload / sync via Node.js or Python S3 client:
npm run hf:upload
python -m rag_pipeline.hf_storage --upload-kb
```

---

---

<a id="russian"></a>

> Язык: [Switch to English](#english) | **Русский**

## О проекте

**Legal RAG Assistant** — это full-stack веб-приложение и модульный конвейер сбора и индексации данных для юридических задач в Российской Федерации. Система рассчитана на широкий спектр правовых запросов(с упором на автомобильную отрасль).

Система объединяет:
1. **Двухэтапный гибридный RAG-движок** на базе Google Gemini API, морфологического поиска BM25 (`pymorphy3` / стеммер Портера), векторного поиска ChromaDB (`BAAI/bge-m3`) и двухэтапного реранкинга с Cross-Encoder (`BAAI/bge-reranker-v2-m3`).
2. **Единый сервис Express (Node.js) + React 19 (Tailwind CSS)** с асинхронной обработкой запросов, правой панелью-инспектором первоисточников, разбором прикрепленных документов (`PDF`, `DOCX`, `TXT`), светлой/темной темой и встроенными справочниками **Нормативно-правовой базы** и **ПДД РФ**.
3. **Cloud-Native хранение без локального диска** для запуска на **Red Hat OpenShift**: профили пользователей и чаты хранятся в **Supabase (PostgreSQL)**, а база знаний и вложения пользователей синхронизируются из **Hugging Face Bucket (`ML-Khan/auto-legal-ai`, S3-совместимое хранилище)**.

---

## Архитектура системы

```mermaid
flowchart TB
    subgraph Client["Фронтенд (React 19 + Vite + Tailwind CSS)"]
        Auth["AuthGate (Почта + Имя / Гость / Токен устройства)"]
        Chat["ChatView + Загрузка файлов"]
        Inspector["SourceInspector (10 / 5 источников + скоры)"]
        Explorers["LegalExplorerView и PddExplorerView"]
    end

    subgraph Server["Сервер (Express + Node.js на Red Hat OpenShift)"]
        API["REST API (/api/chat/ask, /api/kb/*, /api/auth/*, /healthz)"]
        RAG["server/ragEngine.ts (BM25 + RRF + Query Router + Fallback)"]
        Extractor["server/fileExtractor.ts (PDF / DOCX / TXT)"]
        HFSync["server/hfStorage.ts (Мульти-префиксная синхронизация HF Bucket)"]
        DB["server/db.ts (Supabase PG + фоллбэк в /tmp)"]
    end

    subgraph External["Облачные и ИИ-сервисы"]
        Gemini["Google Gemini API (Выделение тем + Генерация ответа)"]
        HF[("Hugging Face Bucket<br/>ML-Khan/auto-legal-ai<br/>root/ или data/ или kb/ + attachments/")]
        PG[("Supabase PostgreSQL<br/>rag_users, rag_chats, rag_messages, rag_documents")]
    end

    subgraph Offline["Офлайн-сбор и индексация (Python)"]
        Collectors["rag_collectors (Playwright, BeautifulSoup, pypdf)"]
        Chunker["rag_pipeline/chunker.py (Parent-Document Small-to-Big)"]
        Indexer["rag_pipeline/indexer.py (ChromaDB + сериализованный BM25)"]
    end

    Auth --> API
    Chat --> API
    Explorers --> API
    Chat --> Inspector

    API --> Extractor
    API --> RAG
    API --> DB
    API --> HFSync

    RAG -->|Этапы 1 и 2| Gemini
    HFSync <-->|Синхронизация БЗ и вложений| HF
    DB <--> PG

    Collectors --> Chunker --> Indexer
    Indexer -->|hf sync / Загрузка готового индекса БЗ| HF
```

### Двухэтапный сценарий поиска (10 / 5 первоисточников)
- **Gemini API доступен (10 источников):** `QueryRouter` определяет целевые коллекции -> Этап 1 отбирает **5 базовых фрагментов** -> Gemini формулирует **2–6 поисковых подтем** -> Этап 2 собирает до **~40 кандидатов**, переранжирует их и добавляет **5 тематических источников** -> Итого **10 первоисточников**.
- **Резервный сценарий при сбое Gemini API (5 источников):** поиск ограничивается **5 базовыми фрагментами**, после чего формируется структурированный локальный ответ по найденным нормам.

---

## Структура проекта

```text
auto-legal-ai/
├── server.ts                    # Точка входа Express, API, синхронизация HF Bucket при старте
├── server/                      # Серверная логика (Node.js)
│   ├── config.ts
│   ├── hfStorage.ts
│   ├── db.ts
│   ├── ragEngine.ts
│   ├── russianStemmer.ts
│   └── fileExtractor.ts
├── src/                         # Фронтенд (React 19)
│   ├── App.tsx
│   └── components/
│       ├── ChatView
│       ├── Sidebar
│       ├── SourceInspector
│       ├── LegalExplorerView
│       └── PddExplorerView
├── rag_pipeline/                # Офлайн-индексация (Python)
│   ├── config.py
│   ├── chunker.py
│   ├── indexer.py
│   ├── retriever.py
│   ├── generator.py
│   └── hf_storage.py
├── rag_collectors/              # Сборщики данных (Python)
│   ├── runner.py
│   ├── config/settings.py
│   └── collectors/
│       ├── gk_nk_laws
│       ├── vsrf_court
│       ├── pdd
│       └── auto_news
├── ui/                          # Иконки для светлой и тёмной темы
├── data/                        # Загружается из HF Bucket ML-Khan/auto-legal-ai
│   ├── legal/
│   ├── pdd/
│   ├── court/
│   ├── news/
│   └── chroma/
├── requirements.txt             # Серверная работа с готовой БЗ
└── requirements-ingest.txt      # Сбор данных и индексация
```
## Ключевые возможности

- **Гибридный поиск и реранкинг:** объединяет морфологический лексический поиск BM25 (`pymorphy3` / стеммер Портера), плотные эмбеддинги ChromaDB (`BAAI/bge-m3`), Reciprocal Rank Fusion (RRF), приоритетный буст отраслевых норм и двухэтапный реранкинг (эвристика -> `BAAI/bge-reranker-v2-m3`).
- **Иерархический чанкинг (Parent-Document / Small-to-Big):** разбивает ~20 000 статей кодексов (ГК РФ, НК РФ, КоАП РФ, законы о лизинге и ОСАГО), главы ПДД и акты ВС РФ на точные поисковые фрагменты, сохраняя полные тексты статей для просмотра.
- **Справочники НПА и ПДД РФ:**
  - Зависимая фильтрация категорий по выбранному кодексу/закону (`ГК РФ`, `НК РФ` и др.).
  - Интерактивный просмотр глав ПДД с подсветкой ключевых слов и прямыми ссылками из ответов ассистента (`?doc=...`, `?pdd=...`).
- **Асинхронный RAG-чат и работа с документами:** фоновые задачи без блокировки интерфейса, извлечение текста из `PDF`, `DOCX` и `TXT` (с поддержкой кириллических имен файлов и временными ссылками Hugging Face Bucket), закрепление/переименование/удаление чатов, автовход по токену устройства и гостевой режим.
- **Готовность к Red Hat OpenShift:**
  - Поддержка произвольного non-root UID в OpenShift: проверка прав записи для `./data`, `./data/chats` и `./logs` с автоматическим переключением на `/tmp/legal-rag-*`.
  - Устойчивая синхронизация Hugging Face Bucket (`ML-Khan/auto-legal-ai`) по S3 API (`https://ml-khan.s3.hf.co`, `us-east-1`, `path`-стиль адресации и `when_required` чексуммы) с поддержкой корневых директорий (`legal/`, `pdd/`, ...), `data/` и `kb/`.

---

## Разделение Python-зависимостей

Зависимости разделены на два контура, чтобы серверный контейнер не тянул браузерные и скрапинговые пакеты:

| Файл | Назначение | Состав |
|---|---|---|
| `requirements.txt` | **Серверный запуск** (работа с уже готовой индексированной БЗ) | `google-genai`, `pymorphy3`, `chromadb`, `sentence-transformers`, `pypdf`, `python-docx`, `psycopg2-binary`, `boto3` |
| `requirements-ingest.txt` | **Модуль сбора данных и индексации** (офлайн / воркер) | `-r rag_collectors/requirements.txt` + `pandas`, `chromadb`, `sentence-transformers`, `pymorphy3`, `boto3`, `pyyaml` |
| `rag_collectors/requirements.txt` | **Изолированные коллекторы** | `playwright`, `requests`, `beautifulsoup4`, `pypdf`, `pyyaml`, `lxml` |

---

## Деплой на Red Hat OpenShift

### 1. Переменные окружения

Настройте переменные в OpenShift `Deployment` / `Secret` / `ConfigMap` (шаблон — в `.env.example`):

```bash
# Параметры сервера
PORT=8080
NODE_ENV=production
# Опционально: явный каталог с правами записи (иначе используется авто-фоллбэк в /tmp/legal-rag-data)
RAG_DATA_DIR=/tmp/legal-rag-data

# Google Gemini API
GEMINI_API_KEY=your_gemini_api_key
LLM_MODEL_NAME=gemini-4-hydrogen

# Supabase / PostgreSQL
HOST=aws-1-eu-north-1.pooler.supabase.com
DB_PORT=6543
SUPABASE_USER=postgres.your_project_ref
PASSWORD=your_db_password
DB_NAME=postgres

# Hugging Face Bucket Storage (ML-Khan/auto-legal-ai, S3-совместимый API)
AWS_ACCESS_KEY_ID=your_hf_s3_access_key_id
AWS_SECRET_ACCESS_KEY=your_hf_s3_secret_access_key
HF_S3_ENDPOINT=https://ml-khan.s3.hf.co
HF_BUCKET_NAME=auto-legal-ai
HF_REGION=us-east-1
# Опционально: принудительная синхронизация БЗ при каждом старте пода
HF_AUTO_SYNC=false
```

### 2. Диагностика загрузки базы знаний из Hugging Face Bucket в OpenShift

Если приложение запустилось на OpenShift и ИИ отвечает по API, но **база знаний не подгрузилась (`0 статей`)**:
1. **Задайте S3-ключи доступа:** укажите `AWS_ACCESS_KEY_ID` и `AWS_SECRET_ACCESS_KEY` в OpenShift `Secret`. По умолчанию используются координаты бакета `ML-Khan/auto-legal-ai` (`HF_S3_ENDPOINT=https://ml-khan.s3.hf.co`, `HF_BUCKET_NAME=auto-legal-ai`, `HF_REGION=us-east-1`).
2. **Права записи в OpenShift (arbitrary non-root UID):** если каталог `./data` в образе контейнера доступен только на чтение, сервер автоматически переключается на `/tmp/legal-rag-data` (либо смонтируйте `emptyDir`/PVC и укажите `RAG_DATA_DIR`).
3. **Структура ключей в бакете:** синхронизация сначала проверяет корень бакета (`legal/`, `pdd/`, `court/`, `news/`, `cars/`, `chroma/` — как при `hf sync ./data hf://buckets/ML-Khan/auto-legal-ai`), а затем префиксы `data/` и `kb/`.
4. **Проверка состояния:** откройте `GET /healthz` или `GET /api/health` для просмотра поля `hfSync` (`bucketId`, `bucket`, `endpoint`, `dataDir`, `prefixUsed`, `found`, `downloaded`, `errors`, `lastError`) или запустите повторную синхронизацию через `POST /api/kb/sync`.

### 3. Команды сборки и запуска

```bash
npm ci
npm run build
npm run start
```

Эндпоинты для OpenShift `readinessProbe` / `livenessProbe`:
- `GET /healthz`
- `GET /api/health`

---

## Локальный запуск и обновление базы знаний

### Запуск веб-приложения (Node.js + React)

```bash
npm install
cp .env.example .env
# Заполните GEMINI_API_KEY, Supabase и S3-ключи Hugging Face Bucket в .env
npm run dev
```

Интерфейс будет доступен на `http://localhost:3000`.

### Сбор данных, переиндексация и синхронизация с Hugging Face Bucket (`ML-Khan/auto-legal-ai`)

```bash
# 1. Установка зависимостей для сбора и индексации
pip install -r requirements-ingest.txt
playwright install chromium

# 2. Проверка статуса и запуск коллекторов
python rag_collectors/runner.py --status
python rag_collectors/runner.py --collector all

# 3. Построение ParentStore, векторного индекса ChromaDB и сериализованного BM25
python reindex_rag.py

# 4. Синхронизация готовой БЗ (data/{legal,pdd,court,news,cars,chroma}) в Hugging Face Bucket
hf sync ./data hf://buckets/ML-Khan/auto-legal-ai
# Или загрузка через Node.js / Python S3-клиент:
npm run hf:upload
python -m rag_pipeline.hf_storage --upload-kb
```
