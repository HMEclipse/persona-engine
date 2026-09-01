from datetime import datetime
from pydantic import BaseModel, Field


# --- User schemas ---

class UserUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    pronouns: str | None = Field(None, max_length=50)
    avatar_url: str | None = None
    description: str | None = None


class UserResponse(BaseModel):
    id: str
    name: str | None
    pronouns: str | None
    avatar_url: str | None
    description: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Character schemas ---

class CharacterCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    tagline: str | None = Field(None, max_length=200)
    description: str | None = None
    persona: str = Field(..., min_length=1)
    greeting: str | None = None
    avatar_url: str | None = None


class CharacterUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    tagline: str | None = Field(None, max_length=200)
    description: str | None = None
    persona: str | None = Field(None, min_length=1)
    greeting: str | None = None
    avatar_url: str | None = None


class CharacterResponse(BaseModel):
    id: str
    name: str
    tagline: str | None
    description: str | None
    persona: str
    greeting: str | None
    avatar_url: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CharacterGenerateRequest(BaseModel):
    idea: str = Field(..., min_length=1, max_length=2000)


class CharacterGenerateResponse(BaseModel):
    name: str = ""
    tagline: str = ""
    description: str = ""
    persona: str = ""
    greeting: str = ""


# --- Message schemas ---

class MessageResponse(BaseModel):
    id: str
    role: str
    content: str
    order: int
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)


# --- Conversation schemas ---

class ConversationResponse(BaseModel):
    id: str
    character_id: str
    title: str | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ConversationDetailResponse(ConversationResponse):
    messages: list[MessageResponse] = []

    model_config = {"from_attributes": True}
