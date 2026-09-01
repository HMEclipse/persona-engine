from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from database import get_db
from models import User
from schemas import UserResponse, UserUpdate

router = APIRouter(prefix="/api/user", tags=["user"])

# We'll use a singleton user (ID = "default")
DEFAULT_USER_ID = "default"


def _get_or_create_user(db: Session) -> User:
    """Get or create the default user"""
    user = db.query(User).filter(User.id == DEFAULT_USER_ID).first()
    if not user:
        user = User(id=DEFAULT_USER_ID)
        db.add(user)
        db.commit()
        db.refresh(user)
    return user


@router.get("/", response_model=UserResponse)
def get_user(db: Session = Depends(get_db)):
    """Get the current user profile"""
    user = _get_or_create_user(db)
    return user


@router.put("/", response_model=UserResponse)
def update_user(data: UserUpdate, db: Session = Depends(get_db)):
    """Update the current user profile"""
    user = _get_or_create_user(db)
    
    if data.name is not None:
        user.name = data.name
    if data.pronouns is not None:
        user.pronouns = data.pronouns
    if data.avatar_url is not None:
        user.avatar_url = data.avatar_url
    if data.description is not None:
        user.description = data.description
    
    db.commit()
    db.refresh(user)
    return user
