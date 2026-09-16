import json
import os
from pathlib import Path
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database import get_db
from models import Character, Conversation, Message

router = APIRouter(prefix="/api/settings", tags=["settings"])

_data_dir = Path(os.environ.get("DATABASE_PATH", "")).parent if os.environ.get("DATABASE_PATH") else Path(__file__).resolve().parent.parent
SETTINGS_FILE = _data_dir / "settings.json"

DEFAULT_SETTINGS = {
    "provider": "local",
    "local_mode": "ollama",  # "ollama" or "custom"
    "ollama_url": os.environ.get("OLLAMA_BASE_URL", "http://localhost:11434"),
    "ollama_model": "",
    "custom_server_url": "http://localhost:1234/v1",  # Fallback for custom servers
    "openai_api_key": "",
    "openai_model": "gpt-4o",
    "anthropic_api_key": "",
    "anthropic_model": "claude-sonnet-4-20250514",
}


def _load() -> dict:
    if SETTINGS_FILE.exists():
        data = json.loads(SETTINGS_FILE.read_text())
        return {**DEFAULT_SETTINGS, **data}
    return dict(DEFAULT_SETTINGS)


def _save(settings: dict) -> None:
    SETTINGS_FILE.write_text(json.dumps(settings, indent=2))


@router.get("/")
def get_settings():
    settings = _load()
    return _redact(settings)


@router.put("/")
def update_settings(body: dict):
    current = _load()
    allowed = set(DEFAULT_SETTINGS.keys())
    for key, value in body.items():
        if key in allowed:
            current[key] = value
    _save(current)
    return _redact(current)


@router.delete("/database", status_code=204)
def clear_database(db: Session = Depends(get_db)):
    """Delete all characters, conversations, and messages. Irreversible."""
    db.query(Message).delete()
    db.query(Conversation).delete()
    db.query(Character).delete()
    db.commit()


def _redact(settings: dict) -> dict:
    """Return settings with API keys masked for the frontend."""
    out = dict(settings)
    for key in ("openai_api_key", "anthropic_api_key"):
        val = out.get(key, "")
        if val and len(val) > 8:
            out[key] = val[:4] + "•" * (len(val) - 8) + val[-4:]
        elif val:
            out[key] = "•" * len(val)
    return out


def get_raw_settings() -> dict:
    """Return settings with full API keys (for internal use only)."""
    return _load()
