# Persona Engine — Detailed Setup Guide

Complete setup instructions for developers and advanced users.

---

## Table of Contents

1. [Overview](#overview)
2. [Setup Paths](#setup-paths)
3. [Path 1: Docker + Ollama (Easiest)](#path-1-docker--ollama-easiest)
4. [Path 2: Docker + Local LM Studio](#path-2-docker--local-lm-studio)
5. [Path 3: Manual Setup (Python + Node.js)](#path-3-manual-setup-python--nodejs)
6. [LLM Configuration](#llm-configuration)
7. [API Endpoints Reference](#api-endpoints-reference)
8. [Project Structure](#project-structure)
9. [Running Tests](#running-tests)
10. [Troubleshooting](#troubleshooting)

---

## Overview

**Persona Engine** is a local Character.AI clone that runs entirely on your machine:

| Component | Tech | Purpose |
|-----------|------|---------|
| **Frontend** | React 18 + Vite | User interface (http://localhost:3000) |
| **Backend** | Python FastAPI | REST API (http://localhost:8000) |
| **Database** | SQLite | Stores characters, conversations, messages |
| **LLM** | Ollama / LM Studio / API | Generates character responses |

All data is stored locally. Nothing is sent to external services unless you explicitly configure cloud APIs (OpenAI, Anthropic).

---

## Setup Paths

Choose based on your preference:

| Path | Easiest? | Requires | LLM Source | Setup Time |
|------|----------|----------|------------|------------|
| **1: Docker + Ollama** | ✅ Yes | Docker Desktop | Containerized (easiest) | 5 min + model download |
| **2: Docker + LM Studio** | ⚠️ Medium | Docker + LM Studio | Local app on PC | 10 min |
| **3: Manual Setup** | ❌ Complex | Python + Node.js + LM Studio | Local app on PC | 20 min |

---

## Path 1: Docker + Ollama (Easiest)

**Best for:** Non-technical users, quickest setup, no extra software.

Ollama runs in a Docker container. You download models from the app's Settings tab. No command line needed after the first run.

### Step 1: Install Docker Desktop

- Download [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Install and start it
- Verify: Open Command Prompt and run `docker --version` (should show `Docker version 20.x+`)

### Step 2: Start the Application

1. Navigate to the project folder:
   ```cmd
   cd path\to\persona-engine
   ```

2. Start containers:
   ```cmd
   docker compose up --build
   ```
   
   On first run, this builds images and starts containers. Wait for output like:
   ```
   characterai-frontend | ➜  Local:   http://localhost:3000
   ```

3. Open your browser to **http://localhost:3000**

### Step 3: Download a Model (One-Time Setup)

1. Click **Settings** (gear icon) in the top-right
2. Click the **Models** tab
3. Select your GPU's VRAM (4GB, 8GB, 12GB, 16GB, or 24GB)
4. Click **Download** on a recommended model
5. Wait for the download to complete (takes 5-30 minutes depending on model size and internet speed)
6. Click **Use for chats** to activate the exact downloaded model tag

The progress bar tracks the current download layer. Failed or interrupted
downloads show an error and can be retried. The recommendation filter includes
runtime headroom for roughly 4K context; download size is not total VRAM use.
See the [model recommendations](README.md#recommended-models) for tags and tradeoffs.

### Step 4: Stopping & Restarting

**To stop the app:**
```cmd
docker compose down
```
(In the terminal running `docker compose up`, press `Ctrl+C`)

**To start it again:**
```cmd
docker compose up
```
(Models stay on your PC — no re-download needed)

**To run in the background** (so you don't need the terminal open):
```cmd
docker compose up -d
```

Then view logs with:
```cmd
docker compose logs -f
```

### Step 5: Complete Removal

If you want to delete the entire project:
```cmd
docker compose down
rmdir /s persona-engine
```
Everything (database, models, settings) is deleted from your PC.

---

## Path 2: Docker + Local LM Studio

**Best for:** Users who already have LM Studio installed, or prefer managing LLMs separately.

### Step 1: Install & Start LM Studio

1. Download [LM Studio](https://lmstudio.ai)
2. Open LM Studio
3. Go to **Search / Discover** tab and download a model (e.g., Mistral 7B)
4. Go to **Local Server** tab
5. Select your model and click **Start Server**
6. Verify it's running:
   ```cmd
   curl http://localhost:1234/v1/models
   ```
   You should get a JSON response.

**Important:** LM Studio must be running before you start the app.

### Step 2: Install Docker Desktop

- Download [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Install and start it

### Step 3: Start Persona Engine

```cmd
cd path\to\persona-engine
docker compose up --build
```

### Step 4: Configure LLM in Settings

1. Open http://localhost:3000
2. Click **Settings** → **LLM Provider**
3. Select **"Local LLM (Custom Server)"**
4. Enter URL: `http://host.docker.internal:1234/v1`

   > **Why `host.docker.internal`?** Inside Docker, `localhost` = the container, not your PC. Docker resolves `host.docker.internal` to your machine.

5. In **LM Studio**, go to **Local Server** tab and enable **"Serve on Local Network"** so the container can reach it
6. Click **Save Settings**

### Step 5: Create Characters & Chat

You're ready! Click "New Character" to start.

---

## Path 3: Manual Setup (Python + Node.js)

**Best for:** Developers who want to run code directly without Docker, or need to modify backend/frontend.

### Prerequisites

- **Python 3.11+** — [download](https://www.python.org/downloads/) (check "Add Python to PATH" during install)
- **Node.js 18+ (LTS)** — [download](https://nodejs.org/)
- **LM Studio** — [download](https://lmstudio.ai) and start a local server

Verify installations:
```cmd
python --version
node --version
npm --version
```

### Step 1: Set Up Backend

```cmd
cd path\to\persona-engine\backend
```

Create a virtual environment:
```cmd
python -m venv venv
```

Activate it:
```cmd
venv\Scripts\activate.bat
```

Install dependencies:
```cmd
pip install -r requirements.txt
```

Start the backend server:
```cmd
uvicorn main:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

**Keep this terminal open.**

### Step 2: Set Up Frontend

Open a **second terminal**:

```cmd
cd path\to\persona-engine\frontend
npm install
npm run dev
```

You should see:
```
➜  Local:   http://localhost:5173
```

### Step 3: Open the App

Visit **http://localhost:5173** in your browser.

### Step 4: Start LM Studio

1. Open LM Studio
2. Download a model (Mistral, Llama, etc.)
3. Go to **Local Server** tab
4. Select the model and click **Start Server**
5. It should run on **http://localhost:1234**

### Step 5: Configure Settings

In the app:
1. Click **Settings** → **LLM Provider**
2. Select **"Local LLM"**
3. Enter URL: `http://localhost:1234/v1`
4. Click **Save Settings**

### Step 6: Create Characters & Chat

Now you can create characters and start chatting!

---

## LLM Configuration

Click **Settings** (gear icon) → **Provider** to configure.

### Ollama (Containerized in Docker)

- **Mode:** Ollama
- **Ollama URL:** `http://ollama:11434` for the existing compose deployment; `OLLAMA_BASE_URL` supplies this default
- For a native backend and native Ollama, save `http://localhost:11434` instead
- Existing saved URLs take precedence; update an outdated URL in Provider settings
- Go to **Models** to download models, then click **Use for chats**
- Models are stored in `ollama-data/` folder in your project

### Local LM Studio or Custom Server

- **Mode:** Custom Server
- **URL:** 
  - If backend is on your PC: `http://localhost:1234/v1`
  - If backend is in Docker: `http://host.docker.internal:1234/v1`
  - For other servers/ports: match the pattern (e.g., `http://host.docker.internal:11434/v1` for Ollama on port 11434)

> **Critical:** URL must end with `/v1` — that's the OpenAI-compatible API path.

### OpenAI API

- **Provider:** OpenAI
- **API Key:** Paste your key (starting with `sk-`)
- **Model:** Usually `gpt-4o` or `gpt-4-turbo`
- Charges per API call

### Anthropic API

- **Provider:** Anthropic
- **API Key:** Paste your key (starting with `sk-ant-`)
- **Model:** Usually `claude-sonnet-4-20250514`
- Charges per API call

---

## API Endpoints Reference

Backend runs on **http://localhost:8000** (or inside Docker container).

### Interactive Docs

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

### Common Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Verify API is running |
| `POST` | `/api/characters/` | Create new character |
| `GET` | `/api/characters/` | List all characters |
| `GET` | `/api/characters/{id}` | Get character details |
| `PATCH` | `/api/characters/{id}` | Update character |
| `DELETE` | `/api/characters/{id}` | Delete character |
| `POST` | `/api/characters/{id}/conversations` | Start conversation |
| `GET` | `/api/characters/{id}/conversations` | List conversations |
| `POST` | `/api/conversations/{id}/chat` | Send message |
| `POST` | `/api/conversations/{id}/chat/stream` | Stream response |
| `GET` | `/api/settings/` | Get LLM settings |
| `PUT` | `/api/settings/` | Update LLM settings |
| `GET` | `/api/user/` | Get user profile |
| `PUT` | `/api/user/` | Update user profile |

### LLM Management Endpoints (Docker + Ollama only)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/llm/status` | Check if Ollama is running |
| `GET` | `/api/llm/models/by-vram/{gb}` | Get models for VRAM tier |
| `GET` | `/api/llm/installed` | List installed models |
| `POST` | `/api/llm/pull` | Download a model |
| `DELETE` | `/api/llm/delete/{model}` | Delete a model |

---

## Project Structure

```
persona-engine/
├── README.md                # Quick start guide
├── SETUP_GUIDE.md           # This file
├── docker-compose.yml       # Docker services definition
│
├── backend/
│   ├── main.py              # FastAPI app
│   ├── database.py          # SQLite setup
│   ├── models.py            # Data models
│   ├── schemas.py           # Request/response schemas
│   ├── requirements.txt     # Python dependencies
│   ├── Dockerfile
│   ├── routers/
│   │   ├── characters.py    # Character endpoints
│   │   ├── chats.py         # Chat endpoints
│   │   ├── settings.py      # Settings endpoints
│   │   ├── llm.py           # LLM management (Ollama)
│   │   └── user.py          # User profile endpoints
│   ├── services/
│   │   └── llm.py           # LLM client
│   └── tests/
│       └── test_api.py      # Pytest tests
│
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── index.html
    ├── Dockerfile
    └── src/
        ├── App.jsx
        ├── pages/
        ├── components/
        ├── api/
        │   └── client.js
        └── styles/
```

---

## Running Tests

Backend includes pytest tests:

```cmd
cd backend
python -m pytest tests/ -v
```

Tests use an in-memory database, so they don't affect your real data.

---

## Troubleshooting

### "Cannot connect to Ollama"

**Docker:** Make sure containers are running (`docker ps`) and try accessing http://localhost:8000/api/llm/status

**LM Studio:** Ensure LM Studio is running and the server is started in the **Local Server** tab. If running in Docker, enable **"Serve on Local Network"** in LM Studio.

### "http://localhost:3000 won't open"

**Docker:** 
- Check if containers are running: `docker ps`
- View logs: `docker compose logs`
- Rebuild: `docker compose down && docker compose up --build`

**Manual setup:**
- Ensure frontend dev server is running (terminal should show `http://localhost:5173`)
- Check if you're on the correct port

### "Model download stuck or very slow"

- Check your internet connection
- Large models (10GB+) take time
- Try restarting: stop Docker (`docker compose down`), start again (`docker compose up`)

### "502 Bad Gateway when chatting"

**Common cause:** LLM not running or wrong URL configured

- **For Ollama:** Make sure model is downloaded and Ollama container is running
- **For LM Studio:** Check LM Studio is running, server is started, and "Serve on Local Network" is enabled
- **Check the URL:** Go to Settings → verify the LLM URL is correct

### "Database reset / lost all characters"

If you ran `docker compose down -v`, the database volume was deleted. To prevent this:
- Use `docker compose down` (without `-v`) to keep data
- Keep the `backend/data/` folder and its contents

---

## Tips for Development

### Rebuilding After Code Changes

**Docker:**
```cmd
docker compose down
docker compose up --build
```

**Manual (Python + Node.js):**
- Backend auto-reloads with `--reload` flag
- Frontend auto-reloads (Vite watches files)
- Just save your changes

### Accessing Container Logs

```cmd
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f ollama
```

### Entering a Container Shell

```cmd
docker exec -it characterai-backend bash
docker exec -it characterai-ollama bash
```

---

## Performance Tips

- **GPU VRAM:** Larger models (13B+) are slower on CPUs; use smaller models (7B) for fast responses
- **Model Quantization:** Q4_K_M and Q5_K_M quantizations are good speed/quality trade-offs
- **Container Resources:** Docker Desktop → Preferences → Resources: set CPU/RAM for containers
- **Stop background services:** Close unused apps to free up VRAM
