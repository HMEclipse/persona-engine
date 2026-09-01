from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import engine, Base
from models import User, Character, Conversation, Message  # Ensure all models are loaded
from routers import characters, chats, settings, user, llm

# Create all tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Persona Engine", version="1.0.0")

# CORS – allow the Vite dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(characters.router)
app.include_router(chats.router)
app.include_router(settings.router)
app.include_router(user.router)
app.include_router(llm.router)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}
