from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from database import get_db
import schemas
import ai_engine

router = APIRouter(prefix="/api/assistant", tags=["AI Intelligence & Chatbot Assistant"])

@router.post("/chat", response_model=schemas.ChatQueryResponse)
def chat_with_assistant(req: schemas.ChatQueryRequest, db: Session = Depends(get_db)):
    result = ai_engine.process_chat_query(db, req.question)
    return result
