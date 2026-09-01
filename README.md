# Persona Engine

A local, unfiltered Character.AI clone powered by **LM Studio** (or any OpenAI-compatible local LLM).

I did use a lot of copilot while creating and testing the system. 

## Architecture

| Layer | Tech |
|-------|------|
| Frontend | React 18 + Vite |
| Backend | Python FastAPI |
| Database | SQLite (auto-created) |
| LLM | LM Studio (OpenAI-compatible API on `localhost:1234`) |

## Prerequisites

- **LM Studio** – download from [lmstudio.ai](https://lmstudio.ai), load a model, and start the local server (default: `http://localhost:1234`)
- **Docker Desktop** (recommended) – [download here](https://www.docker.com/products/docker-desktop/) – OR manually: Python 3.11+ and Node.js 18+

## Quick Start (Docker – Recommended)

1. **Start LM Studio** – open the app, load a model, go to **Local Server** tab, and click **Start Server**
2. **Run the app** – in the project root directory:
   ```bash
   docker compose up --build
   ```
3. **Open your browser** – go to http://localhost:3000

That's it! Docker handles both backend and frontend for you.

## Manual Setup (Without Docker)

If you prefer to run services manually without Docker, see [SETUP_GUIDE.md](SETUP_GUIDE.md) for step-by-step instructions on running the backend and frontend separately.

## Using the App

1. **Set up your profile** – click the gear icon and go to "User Profile" to add your name, pronouns, photo, and description. Your preferences are shared with characters to personalize conversations.
2. **Create a character** – click "New Character", give it a name, persona, and optional greeting
3. **Chat** – click the chat icon on any character card
4. **Manage conversations** – sidebar shows all chats with a character; create new or delete old ones
5. **Settings** – click the gear icon to:
   - **User Profile** – manage your personal information and photo
   - **LLM Provider** – configure your LLM (Local, OpenAI, or Anthropic)
   - **Danger Zone** – permanently clear the database

## Project Structure

```
backend/
├── main.py              # FastAPI app entry point
├── database.py          # SQLAlchemy setup
├── models.py            # DB models (Character, Conversation, Message)
├── schemas.py           # Pydantic request/response schemas
├── routers/
│   ├── characters.py    # Character CRUD endpoints
│   └── chats.py         # Conversation & chat endpoints
├── services/
│   └── llm.py           # LM Studio API client
└── tests/
    └── test_api.py      # API tests

frontend/
├── src/
│   ├── App.jsx
│   ├── api/client.js    # API client with streaming support
│   ├── components/      # Reusable UI components
│   ├── pages/           # Route pages
│   └── styles/          # CSS
└── vite.config.js       # Vite config with API proxy
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/user/` | Get current user profile |
| PUT | `/api/user/` | Update user profile |
| GET | `/api/characters/` | List all characters |
| POST | `/api/characters/` | Create character |
| GET | `/api/characters/:id` | Get character |
| PATCH | `/api/characters/:id` | Update character |
| DELETE | `/api/characters/:id` | Delete character |
| POST | `/api/characters/:id/conversations` | New conversation |
| GET | `/api/characters/:id/conversations` | List conversations |
| GET | `/api/conversations/:id` | Get conversation + messages |
| DELETE | `/api/conversations/:id` | Delete conversation |
| POST | `/api/conversations/:id/chat` | Send message (non-streaming) |
| POST | `/api/conversations/:id/chat/stream` | Send message (streaming SSE) |

## Running Tests

```bash
cd backend
pytest tests/ -v
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `LM_STUDIO_BASE_URL` | `http://localhost:1234/v1` | LM Studio API endpoint (set in `services/llm.py`) |

## Data Storage

All data is stored **locally on your machine** and is **never transmitted** to external services (unless you explicitly configure OpenAI or Anthropic as your LLM provider):

### Database Files
- **SQLite Database**: `backend/characterai.db` (auto-created on first run)
  - Characters
  - Conversations
  - Messages
  - User profile (name, pronouns, avatar, description)

### Settings
- **Settings File**: `backend/settings.json` (auto-created)
  - LLM provider configuration
  - API keys (if using OpenAI or Anthropic)

### Avatar Images
- Stored as **base64-encoded data** directly in the database
- No external image uploads or URLs required

### .gitignore Protection
A `.gitignore` file is included to ensure:
- Database files (`*.db`, `*.sqlite`) are never committed
- Settings files (`settings.json`) are never committed
- Virtual environments and dependencies are excluded
- No sensitive data is accidentally pushed to GitHub

**To contribute or share this project safely**: The repository contains only code. All data remains on your local machine.

## License

MIT
