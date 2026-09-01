import json
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from database import get_db
from models import Character, Conversation, Message, User
from schemas import (
    ChatRequest,
    ConversationResponse,
    ConversationDetailResponse,
)
from services.llm import chat_completion, chat_completion_stream

router = APIRouter(prefix="/api", tags=["chats"])


def _get_user_info(db: Session) -> tuple[str | None, str | None]:
    """Get user name and description to pass to LLM"""
    user = db.query(User).filter(User.id == "default").first()
    if not user:
        return None, None
    
    user_name = user.name
    user_info_parts = []
    if user.pronouns:
        user_info_parts.append(f"pronouns are {user.pronouns}")
    if user.description:
        user_info_parts.append(user.description)
    
    user_info = ". ".join(user_info_parts) if user_info_parts else None
    return user_name, user_info


@router.post("/characters/{character_id}/conversations", response_model=ConversationDetailResponse, status_code=201)
def create_conversation(character_id: str, db: Session = Depends(get_db)):
    character = db.query(Character).filter(Character.id == character_id).first()
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")

    conversation = Conversation(character_id=character_id, title=f"Chat with {character.name}")
    db.add(conversation)
    db.flush()

    # Add greeting as the first message if the character has one
    if character.greeting:
        greeting_msg = Message(
            conversation_id=conversation.id,
            role="assistant",
            content=character.greeting,
            order=0,
        )
        db.add(greeting_msg)

    db.commit()
    db.refresh(conversation)
    return conversation


@router.get("/characters/{character_id}/conversations", response_model=list[ConversationResponse])
def list_conversations(character_id: str, db: Session = Depends(get_db)):
    character = db.query(Character).filter(Character.id == character_id).first()
    if not character:
        raise HTTPException(status_code=404, detail="Character not found")
    return (
        db.query(Conversation)
        .filter(Conversation.character_id == character_id)
        .order_by(Conversation.updated_at.desc())
        .all()
    )


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailResponse)
def get_conversation(conversation_id: str, db: Session = Depends(get_db)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.delete("/conversations/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: str, db: Session = Depends(get_db)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.delete(conversation)
    db.commit()


@router.post("/conversations/{conversation_id}/chat")
async def send_message(conversation_id: str, data: ChatRequest, db: Session = Depends(get_db)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    character = conversation.character

    # Determine the next message order
    last_order = (
        db.query(Message.order)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.order.desc())
        .first()
    )
    next_order = (last_order[0] + 1) if last_order else 0

    # Save user message
    user_msg = Message(
        conversation_id=conversation_id,
        role="user",
        content=data.message,
        order=next_order,
    )
    db.add(user_msg)
    db.commit()

    # Build message history for the LLM
    db_messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.order)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in db_messages]

    # Get user info for personalization
    user_name, user_info = _get_user_info(db)

    # Get LLM response
    try:
        reply = await chat_completion(character.name, character.persona, history, user_name, user_info)
    except Exception as e:
        raise HTTPException(
            status_code=502,
            detail=f"LLM service error: {str(e)}. Is LM Studio running on localhost:1234?",
        )

    # Save assistant message
    assistant_msg = Message(
        conversation_id=conversation_id,
        role="assistant",
        content=reply,
        order=next_order + 1,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)

    return {"message": {"id": assistant_msg.id, "role": "assistant", "content": reply, "order": assistant_msg.order}}


@router.post("/conversations/{conversation_id}/chat/stream")
async def send_message_stream(conversation_id: str, data: ChatRequest, db: Session = Depends(get_db)):
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")

    character = conversation.character

    last_order = (
        db.query(Message.order)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.order.desc())
        .first()
    )
    next_order = (last_order[0] + 1) if last_order else 0

    user_msg = Message(
        conversation_id=conversation_id,
        role="user",
        content=data.message,
        order=next_order,
    )
    db.add(user_msg)
    db.commit()

    db_messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation_id)
        .order_by(Message.order)
        .all()
    )
    history = [{"role": m.role, "content": m.content} for m in db_messages]

    # Get user info for personalization
    user_name, user_info = _get_user_info(db)

    async def event_generator():
        full_response = []
        try:
            async for token in chat_completion_stream(character.name, character.persona, history, user_name, user_info):
                full_response.append(token)
                yield f"data: {json.dumps({'token': token})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
            return

        # Save the complete response
        complete_text = "".join(full_response)
        assistant_msg = Message(
            conversation_id=conversation_id,
            role="assistant",
            content=complete_text,
            order=next_order + 1,
        )
        db.add(assistant_msg)
        db.commit()

        yield f"data: {json.dumps({'done': True, 'message_id': assistant_msg.id})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
