# Persona Engine

A local, unfiltered Character.AI clone. Create AI characters, customize their personalities, and chat with them entirely on your machine.

## Data & Privacy First

This project exists because **your data should be yours**. Here's why Persona Engine is different:

- **No cloud, no tracking** — Everything runs on your PC. No data leaves your machine unless you explicitly send it (e.g., using OpenAI/Anthropic APIs).
- **No censorship** — Characters say what you tell them to say. No content filters or behavior restrictions imposed by the program.
- **Complete control** — You own your characters, conversations, and chat history. Download it, backup it, delete it — entirely on your terms.
- **No ads, no analytics** — This isn't a service trying to monetize you. It's a tool.

All data is stored **locally** — SQLite database, model files, avatars, everything. Delete the project folder and it's all gone. No hidden cloud backups, no account recovery servers.

---

## What You Need

- **Docker Desktop** – [download here](https://www.docker.com/products/docker-desktop/)
  - Handles everything: LLM, backend, frontend, database
  - One-command setup

## Quick Start (3 Steps)

1. **Start the app:**
   ```bash
   docker compose up --build
   ```
   
2. **Open in browser:** Go to [http://localhost:3000](http://localhost:3000)

3. **Download an AI model:**
   - Click Settings → **Models** tab
   - Pick your GPU's VRAM (4GB, 8GB, 12GB, etc.)
   - Download a model (one-time setup, takes a few minutes)
   - Click **Use for chats** on the downloaded model.

That's it. Everything runs in Docker containers.

## Using the App

- **Profile** — Settings → User Profile (add your name, avatar, preferences)
- **Create Character** — Click "New Character", give it a name and personality
- **Chat** — Click any character card to start talking
- **Settings** — Configure LLM provider (Ollama, OpenAI, Anthropic, or custom server)

---

## For Developers

### Architecture

A fully local, containerized AI character chat system:

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Frontend** | React 18 + Vite | Modern web UI with real-time streaming |
| **Backend** | Python FastAPI | REST API with async/await support |
| **Database** | SQLite | File-based, zero-setup persistence |
| **LLM** | Ollama (containerized) or local server | OpenAI-compatible API backend |

All communication happens locally. The only external calls are if you explicitly configure OpenAI/Anthropic APIs.

### LLM Options

#### Default: Ollama (Containerized)
- Runs in Docker alongside the app
- Download models via Settings > Models, then choose **Use for chats**
- Curated options: Llama 3.2, Qwen 2.5, and Gemma 3 instruction-tuned models
- Free and completely private
- **Recommended for most users**

#### Recommended Models

These explicit Q4_K_M tags replace the old Phi, Neural Chat, Llama 2, Yi, and
oversized Mixtral recommendations. Tags and download sizes were checked against
the linked Ollama model cards. These are practical starting points for character
dialogue and JSON character generation, not a hardware benchmark or a claim to
be the newest models available.

| GPU VRAM | Model / Exact Tag | Approx. Download | Best Starting Use |
|----------|-------------------|------------------|-------------------|
| 4 GB | [Llama 3.2 3B](https://ollama.com/library/llama3.2:3b-instruct-q4_K_M) `llama3.2:3b-instruct-q4_K_M` | 2.0 GB | Lightweight dialogue; less character nuance |
| 8 GB | [Qwen 2.5 7B](https://ollama.com/library/qwen2.5:7b-instruct-q4_K_M) `qwen2.5:7b-instruct-q4_K_M` | 4.7 GB | Everyday roleplay and structured character drafts |
| 12 GB | [Gemma 3 12B](https://ollama.com/library/gemma3:12b-it-q4_K_M) `gemma3:12b-it-q4_K_M` | 8.1 GB | Larger multilingual dialogue alternative |
| 16 GB | [Qwen 2.5 14B](https://ollama.com/library/qwen2.5:14b-instruct-q4_K_M) `qwen2.5:14b-instruct-q4_K_M` | 9.0 GB | More detailed personas and writing |
| 24 GB | [Gemma 3 27B](https://ollama.com/library/gemma3:27b-it-q4_K_M) `gemma3:27b-it-q4_K_M` | 17 GB | Quality-first dialogue, with higher latency |

Qwen 2.5 specifically documents improved roleplay, system-prompt adherence, and
JSON output. These non-thinking instruction models also fit the app's existing
chat and character-generation paths without requiring reasoning-output handling.
Gemma 3 requires Ollama 0.6 or newer. All models retain their own training,
behavioral limitations, and licenses; the app cannot guarantee unrestricted
responses or consistent character fidelity.

VRAM tiers are conservative estimates for roughly **4K context**, including
runtime/KV-cache headroom, not just model-file size. The filter is cumulative:
a larger GPU also sees smaller options, but never a model above its recommended
memory tier. It does not detect hardware, change Ollama's context setting, or
guarantee full GPU offload. Longer contexts, other GPU workloads, and Ollama
configuration can increase memory use. Installed models are listed separately,
regardless of the selected recommendation filter.

#### Ollama Connection and Downloads

Save the Ollama URL in **Settings > Provider** before downloading. Both model
management and chat use this saved address:

- Native backend and native Ollama: `http://localhost:11434`.
- Existing compose deployment: `http://ollama:11434`, supplied as the default by `OLLAMA_BASE_URL`.
- Backend container with Ollama on the host: `http://host.docker.internal:11434`.

Existing saved URLs are preserved; correct them in Settings if they point at an
old server. Downloads stream progress and upstream errors. Percentages apply to
the current model layer, not the entire download. Retry can reuse layers Ollama
has already downloaded. Switching Settings tabs keeps progress; leaving Settings
or reloading disconnects progress tracking and may require a retry/refresh.
An interrupted response is never treated as success. No model downloads happen
automatically. **Use for chats** saves the exact installed tag for both chat and
character generation; download alone does not activate a model.

#### Alternative: Local LM Studio
- Install [LM Studio](https://lmstudio.ai) on your PC
- Configure custom server URL in Settings
- Same privacy, gives you manual control over which model is active

#### Cloud APIs
- **OpenAI** — `gpt-4o`, `gpt-4-turbo` (pay per usage)
- **Anthropic** — `claude-sonnet-4-20250514`, etc. (pay per usage)
- Both work seamlessly if you have an API key

### API Overview

Backend provides REST endpoints for all operations:

**Character Management:**
- `GET /api/characters/` — List all characters
- `POST /api/characters/` — Create new character
- `PATCH /api/characters/{id}` — Update character
- `DELETE /api/characters/{id}` — Delete character

**Conversations:**
- `POST /api/characters/{id}/conversations` — Start new chat
- `GET /api/conversations/{id}` — Get conversation history
- `POST /api/conversations/{id}/chat` — Send message
- `POST /api/conversations/{id}/chat/stream` — Stream response (SSE)

**LLM Management (Ollama only):**
- `GET /api/llm/status` — Check Ollama status
- `GET /api/llm/models/by-vram/{gb}` — Models for VRAM tier
- `GET /api/llm/installed` — List downloaded models
- `POST /api/llm/pull` — Download model; `{"model":"<approved-tag>","stream":true}` returns NDJSON progress/errors; omitting `stream` waits for a JSON result
- `DELETE /api/llm/delete/{model}` — Remove model

**Settings & User:**
- `GET/PUT /api/settings/` — LLM provider configuration
- `GET/PUT /api/user/` — User profile (name, pronouns, avatar)

Full interactive API docs available at `http://localhost:8000/docs` (Swagger UI).

### Tech Stack Details

**Backend:**
- `FastAPI` — High-performance async web framework
- `SQLAlchemy` — ORM for database queries
- `Pydantic` — Request validation
- `httpx` — Async HTTP client for LLM calls
- `pytest` — Test framework

**Frontend:**
- `React 18` — UI library with hooks
- `Vite` — Lightning-fast dev server & build tool
- `Streaming API` — Server-Sent Events (SSE) for real-time chat

**DevOps:**
- `Docker & Docker Compose` — Containerization
- `Nginx` — Frontend reverse proxy

### Directory Structure

```
backend/
├── main.py           # FastAPI app entry point
├── database.py       # SQLAlchemy setup (SQLite)
├── models.py         # ORM models (Character, Conversation, Message)
├── schemas.py        # Pydantic request/response schemas
├── routers/          # API endpoints
│   ├── characters.py
│   ├── chats.py
│   ├── llm.py        # Ollama management
│   └── settings.py
└── services/
    └── llm.py        # LLM provider abstraction

frontend/
├── src/
│   ├── pages/        # Chat, Settings, Home views
│   ├── components/   # Reusable UI components
│   ├── api/client.js # API client with streaming
│   └── styles/
└── vite.config.js    # API proxy setup
```

### Extensibility

The architecture is designed for easy additions:

- **New LLM provider?** Add logic to `backend/services/llm.py` and `backend/routers/settings.py`
- **Custom character fields?** Extend `backend/models.py` and frontend schemas
- **New UI features?** React components in `frontend/src/components/`
- **Database schema changes?** Modify SQLAlchemy models (auto-created on startup)

---

## LLM Options

1. **Start the app:**
   ```bash
   docker compose up --build
   ```
   
2. **Open in browser:** Go to [http://localhost:3000](http://localhost:3000)

3. **Download an AI model:**
   - Click Settings → **Models** tab
   - Pick your GPU's VRAM (4GB, 8GB, 12GB, etc.)
   - Download a model (one-time setup, takes a few minutes)
   - Click **Use for chats** on the downloaded model.

That's it. Everything runs in Docker containers.

## Using the App

- **Profile** — Settings → User Profile (add your name, avatar, preferences)
- **Create Character** — Click "New Character", give it a name and personality
- **Chat** — Click any character card to start talking
- **Settings** — Configure LLM provider (Ollama, OpenAI, Anthropic, or custom server)

## Data & Privacy

All data stays on your machine:
- Characters, conversations, messages — stored locally in SQLite
- AI models — downloaded to your project folder
- Database & settings — in `backend/data/` (deleted when you delete the project)

**Complete removal:** Just delete the project folder. Everything goes with it.

## For Developers

See [SETUP_GUIDE.md](SETUP_GUIDE.md) for:
- Detailed setup instructions (3 paths: Docker + Ollama, Docker + LM Studio, manual setup)
- Development environment configuration
- Complete API reference
- Project structure details
- Troubleshooting guide

## License

MIT
