# Persona Engine — Setup & Run Guide

A step-by-step guide to get the Persona Engine application running on your Windows machine.

---

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites & Setup Paths](#prerequisites--setup-paths)
3. [Step 1 — Install & Start LM Studio (All Paths)](#step-1--install--start-lm-studio-all-paths)
4. [Path A: Manual Setup (Python / Node.js)](#path-a--manual-setup-python--nodejs)
   - [Step A.1 — Set Up the Backend](#step-a1--set-up-the-backend-python--fastapi)
   - [Step A.2 — Set Up the Frontend](#step-a2--set-up-the-frontend-react--vite)
   - [Step A.3 — Open the App](#step-a3--open-the-app)
5. [Path B: Docker Setup](#path-b--docker-setup)
6. [Configuring the LLM Provider (Settings)](#configuring-the-llm-provider-settings)
7. [Running Tests](#running-tests)
8. [API Documentation](#api-documentation)
9. [Project Structure](#project-structure)
10. [Troubleshooting](#troubleshooting)

---

## Overview

This application (Persona Engine) is a local Character.AI clone that lets you create AI characters and chat with them. It uses three components that all need to be running simultaneously:

| Component | Technology | Default URL |
|-----------|------------|-------------|
| **LLM Server** | LM Studio (OpenAI-compatible API) | `http://localhost:1234` |
| **Backend API** | Python 3.11+ / FastAPI / SQLite | `http://localhost:8000` |
| **Frontend UI** | React 18 / Vite | `http://localhost:5173` |

### How the Database Works

The app uses **SQLite** — a file-based database that requires no separate server or container. When the backend starts, it automatically creates a `characterai.db` file that stores all your characters, conversations, and messages. There is no database container to manage.

- **Local dev:** the file lives in the `backend/` folder
- **Docker:** the file lives in a named Docker volume (`db-data`) so data survives container restarts
- **Settings** (`settings.json`) are stored alongside the database

---

## Prerequisites & Setup Paths

You can run Persona Engine via **Path A (Manual)** or **Path B (Docker)** — both require LM Studio. Choose based on your preference:

### Path A: Manual Setup — Install Everything

Choose this if you want full control and don't mind installing dependencies.

**Required:**
1. **LM Studio** — Download from [lmstudio.ai](https://lmstudio.ai)
2. **Python 3.11 or higher**
   - Download from [python.org](https://www.python.org/downloads/)
   - During installation, **check "Add Python to PATH"**
   - Verify: `python --version` → should be `3.11.x` or higher
3. **Node.js 18 or higher**
   - Download from [nodejs.org](https://nodejs.org/) (LTS recommended)
   - Verify: `node --version` and `npm --version`

### Path B: Docker Setup — Minimal Dependencies

Choose this if you prefer containerization and already have Docker installed.

**Required:**
1. **LM Studio** — Download from [lmstudio.ai](https://lmstudio.ai)
2. **Docker Desktop**
   - Download from [docker.com](https://www.docker.com/products/docker-desktop/)
   - Verify: `docker --version` and `docker compose --version`

---

### ➤ Continue Below

**All users:** Start with [Step 1 — Install & Start LM Studio](#step-1--install--start-lm-studio-all-paths).

Then follow either **[Path A](#path-a--manual-setup-python--nodejs)** or **[Path B](#path-b--docker-setup)** depending on your choice above.

---

## Step 1 — Install & Start LM Studio (All Paths)

LM Studio provides the local LLM that powers character conversations. **All setup paths require this step.**

1. **Open LM Studio**

2. **Download a model**
   - Go to the **Search** / **Discover** tab
   - Search for a model (recommended options):
     - `llama-3` — great general-purpose model
     - `mistral` — fast and capable
     - `gemma` — Google's lightweight model
   - Click **Download** on a quantized version (e.g., Q4_K_M for a good balance of speed and quality)

3. **Start the local server**
   - Go to the **Local Server** tab (icon on the left sidebar)
   - Select your downloaded model from the dropdown
   - Click **Start Server**
   - The server starts on `http://localhost:1234` by default

4. **Verify it's running**
   - Open a browser or run:
     ```powershell
     curl http://localhost:1234/v1/models
     ```
   - You should see a JSON response listing the loaded model

> **Important:** LM Studio must be running with a model loaded whenever you want to chat with characters. The backend connects to `http://localhost:1234/v1` for all LLM requests.

---

## Path A: Manual Setup (Python / Node.js)

Follow this path if you chose **Path A** above. This runs the backend and frontend directly on your machine.

### Step A.1 — Set Up the Backend (Python / FastAPI)

Open a **terminal** (PowerShell or Command Prompt) and run the following commands:

#### A.1.1 Navigate to the backend folder

```powershell
cd "path\to\persona-engine\backend"
```

#### A.1.2 Create a Python virtual environment

```powershell
python -m venv venv
```

#### A.1.3 Activate the virtual environment

**Windows (PowerShell):**
```powershell
.\venv\Scripts\Activate.ps1
```

**Windows (Command Prompt):**
```cmd
venv\Scripts\activate.bat
```

> **PowerShell Execution Policy:** If you get an error about scripts being disabled, run this first:
> ```powershell
> Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
> ```

#### A.1.4 Install Python dependencies

```powershell
pip install -r requirements.txt
```

This installs:
- `fastapi` — web framework
- `uvicorn` — ASGI server
- `sqlalchemy` — ORM for SQLite database
- `httpx` — async HTTP client (for calling LM Studio)
- `pydantic` — data validation
- `pytest` / `pytest-asyncio` — testing tools

#### A.1.5 Start the backend server

```powershell
uvicorn main:app --reload --port 8000
```

You should see output like:
```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
```

> **Note:** The `--reload` flag enables auto-reload on code changes (useful for development). A SQLite database file (`characterai.db`) will be automatically created in the `backend/` folder on first run.

**Keep this terminal open — the backend must stay running.**

### Step A.2 — Set Up the Frontend (React / Vite)

Open a **second terminal** (keep the backend terminal running) and run:

#### A.2.1 Navigate to the frontend folder

```powershell
cd "path\to\persona-engine\frontend"
```

#### A.2.2 Install Node.js dependencies

```powershell
npm install
```

#### A.2.3 Start the frontend dev server

```powershell
npm run dev
```

You should see output like:
```
  VITE v5.4.x  ready in XXX ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

> **Note:** The Vite dev server is pre-configured to proxy all `/api` requests to `http://localhost:8000`, so the frontend and backend communicate seamlessly.

**Keep this terminal open — the frontend must stay running.**

### Step A.3 — Open the App

1. Open your browser and go to: **http://localhost:5173**
2. You should see the Persona Engine home page

### Using the App

1. **Create a character** — Click "New Character". You can either:
   - **Generate with AI** — type a rough idea into the **Create with AI** box (e.g. "a grumpy medieval blacksmith who secretly writes poetry") and click **Generate Details**. The AI drafts the name, tagline, description, persona, and greeting for you to review and edit. *(Requires a working LLM provider — see [Configuring the LLM Provider](#configuring-the-llm-provider-settings).)*
   - **Fill it in manually:**
     - **Name** — the character's name (required)
     - **Tagline** — a short description
     - **Description** — detailed background
     - **Persona** — instructions for how the AI should behave as this character (required)
     - **Greeting** — what the character says when a conversation starts
   - **Avatar** — click **Upload Image** to pick a picture from your computer (JP/PNG/etc., max 2 MB). No URL needed — the image is stored with the character.
2. **Start chatting** — Click the chat icon on any character card
3. **Manage conversations** — The sidebar shows all your chats with a character; you can create new conversations or delete old ones
4. **Settings** — Click the gear icon in the navbar to choose your LLM provider (Local, OpenAI, or Anthropic) and set the connection URL / API keys. See [Configuring the LLM Provider (Settings)](#configuring-the-llm-provider-settings).

---

## Configuring the LLM Provider (Settings)

Open the app, then click the **gear icon** (Settings) in the navbar and pick a provider.

### Local LLM (LM Studio, Ollama, etc.)

Enter the **Local LLM URL**. This is an **OpenAI-compatible** endpoint, so it must end with **`/v1`** — that's the path prefix where `/chat/completions` lives. Without `/v1`, requests hit the wrong path and fail.

**Which URL to enter depends on how you run the backend:**

| How you run the app | Local LLM URL to enter |
|---------------------|------------------------|
| Backend directly on your machine (Path A) | `http://localhost:1234/v1` |
| Backend in **Docker** (Path B) | `http://host.docker.internal:1234/v1` |

> **Why the difference?** Inside a Docker container, `localhost` refers to the *container itself*, not your PC — so `http://localhost:1234` can't reach LM Studio and you get a **502 Bad Gateway**. `host.docker.internal` is a special hostname that Docker Desktop resolves to your host machine.

**If you run in Docker, you must also enable network access in LM Studio:** in the **Local Server** tab, turn on **"Serve on Local Network"** (this binds the server to `0.0.0.0`). By default LM Studio only listens on `127.0.0.1`, which the container cannot reach even via `host.docker.internal`.

> Using a different local server or port (e.g. Ollama on `11434`)? Keep the same pattern — match the port and keep the `/v1` suffix, e.g. `http://host.docker.internal:11434/v1`.

### OpenAI / Anthropic

Select the provider, paste your API key, and set the model name. **No URL is required** — the backend calls the official API directly. This works the same whether you run locally or in Docker.

### Danger Zone — Clear Database

At the bottom of the Settings page, **Clear Database** permanently deletes **all** characters, conversations, and messages. It asks for confirmation before deleting, and the action **cannot be undone**.

---

## Path B: Docker Setup

Follow this path if you chose **Path B** above. Docker handles Python, Node.js, and all dependencies automatically.

### Step B.1 — Build & Run Containers

```powershell
cd "path\to\persona-engine"
docker compose up --build
```

First build takes a few minutes. After that, the app is available at **http://localhost:3000**.

### Step B.2 — Containers Overview

| Container | Role | Port |
|-----------|------|------|
| `characterai-backend` | FastAPI API server | Internal (8000) |
| `characterai-frontend` | Nginx serving the built React app + proxying `/api/` to the backend | **3000** → 80 |

There is **no database container** — SQLite runs inside the backend container, with the database file stored in a Docker volume (`db-data`) so your data persists across restarts.

### Step B.3 — Useful Docker Commands

```powershell
# Start in the background
docker compose up --build -d

# View logs
docker compose logs -f

# Stop everything
docker compose down

# Stop and delete all data (characters, conversations, settings)
docker compose down -v

# Rebuild after code changes
docker compose up --build
```

### Step B.4 — LLM Connectivity

When running in Docker, the backend container needs to reach your LLM server:

- **LM Studio on the host machine:** use `http://host.docker.internal:1234/v1` as the Local LLM URL in Settings (Docker Desktop resolves `host.docker.internal` to your host), **and** enable **"Serve on Local Network"** in LM Studio so it accepts the connection. See [Configuring the LLM Provider (Settings)](#configuring-the-llm-provider-settings) for full details.
- **OpenAI / Anthropic:** just enter your API key in Settings — the container can reach external APIs directly.

The `docker-compose.yml` adds `host.docker.internal` to the backend container (via `extra_hosts`) so this hostname also resolves on Linux, not just Docker Desktop.

> **Tip:** Go to **http://localhost:3000** → gear icon → Settings to configure your provider after starting the containers.

---

## Running Tests

The backend includes API tests using `pytest`. To run them:

```powershell
cd backend
.\venv\Scripts\Activate.ps1    # activate venv if not already active
pytest tests/ -v
```

Tests use an **in-memory SQLite database**, so they won't affect your real data.

---

## API Documentation

FastAPI auto-generates interactive API docs. With the backend running, visit:

| URL | Description |
|-----|-------------|
| http://localhost:8000/docs | Swagger UI — interactive API explorer |
| http://localhost:8000/redoc | ReDoc — alternative API reference |
| http://localhost:8000/api/health | Health check endpoint |

### Key API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check — verify API is running |
| `GET` | `/api/characters/` | List all characters |
| `POST` | `/api/characters/` | Create a new character |
| `POST` | `/api/characters/generate` | Draft a character (name, persona, etc.) from an idea using the LLM |
| `GET` | `/api/characters/{id}` | Get a specific character |
| `PATCH` | `/api/characters/{id}` | Update a character |
| `DELETE` | `/api/characters/{id}` | Delete a character |
| `POST` | `/api/characters/{id}/conversations` | Start a new conversation |
| `GET` | `/api/characters/{id}/conversations` | List conversations for a character |
| `GET` | `/api/conversations/{id}` | Get conversation with messages |
| `DELETE` | `/api/conversations/{id}` | Delete a conversation |
| `POST` | `/api/conversations/{id}/chat` | Send a message (non-streaming) |
| `POST` | `/api/conversations/{id}/chat/stream` | Send a message (streaming SSE) |
| `GET` | `/api/settings/` | Get current LLM provider settings |
| `PUT` | `/api/settings/` | Update LLM provider settings |
| `DELETE` | `/api/settings/database` | Clear all characters, conversations, and messages |
| `GET` | `/api/user/` | Get the current user profile |
| `PUT` | `/api/user/` | Update the current user profile (name, pronouns, avatar, description) |

---

## Project Structure

```
persona-engine/
├── SETUP_GUIDE.md           # This file
├── README.md                # Project overview
│
├── backend/
│   ├── main.py              # FastAPI app entry point, CORS config
│   ├── database.py          # SQLAlchemy engine & session setup (SQLite)
│   ├── models.py            # DB models: Character, Conversation, Message
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── requirements.txt     # Python dependencies
│   ├── routers/
│   │   ├── characters.py    # Character CRUD endpoints
│   │   ├── chats.py         # Conversation & messaging endpoints
│   │   └── settings.py      # LLM provider settings endpoints
│   ├── services/
│   │   └── llm.py           # LLM API client (local, OpenAI, Anthropic)
│   ├── tests/
│   │   └── test_api.py      # API tests (pytest)
│   ├── Dockerfile           # Backend container image
│   └── .dockerignore
│
└── frontend/
    ├── index.html           # HTML entry point
    ├── package.json         # Node.js dependencies & scripts
    ├── vite.config.js       # Vite config with API proxy to backend
    └── src/
        ├── App.jsx          # React app with routing
        ├── main.jsx         # React DOM entry point
        ├── api/
        │   └── client.js    # API client with streaming support
        ├── components/
        │   ├── AvatarUpload.jsx  # Image upload + preview for character avatars
        │   ├── CharacterCard.jsx
        │   ├── ChatMessage.jsx
        │   └── Navbar.jsx
        ├── pages/
        │   ├── Home.jsx           # Character listing
        │   ├── CharacterCreate.jsx # Create character form
        │   ├── CharacterEdit.jsx   # Edit character form
        │   ├── Chat.jsx            # Chat interface
        │   └── Settings.jsx        # LLM provider settings
        └── styles/
            └── index.css    # Global styles
```

Top-level Docker files:
```
persona-engine/
├── docker-compose.yml       # Container orchestration
├── backend/Dockerfile       # Backend image
├── frontend/Dockerfile      # Frontend multi-stage image
└── frontend/nginx.conf      # Nginx config for production serving
```

---

## Troubleshooting

### "Cannot connect to LM Studio" / "502 Bad Gateway" / Chat returns errors

- Make sure LM Studio is open, a model is loaded, and the **Local Server** is running
- Check the **Local LLM URL** in Settings is correct for your setup:
  - Running locally: `http://localhost:1234/v1`
  - Running in Docker: `http://host.docker.internal:1234/v1`
- Make sure the URL ends with **`/v1`**
- **If you get a 502 Bad Gateway in Docker:** the container can't reach `localhost`. Use `http://host.docker.internal:1234/v1` **and** enable **"Serve on Local Network"** in LM Studio (it binds to `0.0.0.0`; by default it only listens on `127.0.0.1`)
- Verify LM Studio is reachable from your machine: open `http://localhost:1234/v1/models` in a browser

### PowerShell script execution error when activating venv

Run this command to allow scripts:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Backend won't start — "ModuleNotFoundError"

Make sure your virtual environment is activated:
```powershell
.\venv\Scripts\Activate.ps1
```
Your terminal prompt should show `(venv)` at the beginning.

### Frontend shows "Network Error" or blank page

- Confirm the backend is running on port 8000
- Check the browser console (F12 → Console tab) for error details
- The Vite proxy expects the backend at `http://localhost:8000`

### Port already in use

If port 8000 or 5173 is already taken:

- **Backend:** Use a different port:
  ```powershell
  uvicorn main:app --reload --port 8001
  ```
  Then update `vite.config.js` proxy target to match.

- **Frontend:** Vite will automatically try the next port (5174, etc.)

### Database issues / want to start fresh

Delete the SQLite database file and restart the backend:
```powershell
cd backend
Remove-Item characterai.db
uvicorn main:app --reload --port 8000
```
A fresh database will be created automatically.

### Slow responses from the LLM

- Try a smaller/more quantized model in LM Studio (e.g., 7B Q4 instead of 13B Q8)
- Reduce `max_tokens` in `backend/services/llm.py` (default is 1024)
- Close other GPU-intensive applications

---

## Quick Reference — All Commands

```powershell
# Terminal 1: Backend
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2: Frontend
cd frontend
npm install
npm run dev

# Tests
cd backend
.\venv\Scripts\Activate.ps1
pytest tests/ -v

# Docker (alternative to all above)
docker compose up --build
```

- **Manual setup:** open **http://localhost:5173**
- **Docker:** open **http://localhost:3000**

Start chatting!
