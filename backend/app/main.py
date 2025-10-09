import json
import os
import uuid
from datetime import datetime, timedelta
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .db import get_db, init_resources
from .llm import LLMService
from .models import User, MoodLog, Conversation, Message, Resource
from .sentiment import SentimentAnalyzer

load_dotenv()

app = FastAPI(title="Empatho API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize services
llm_service = LLMService()
sentiment_analyzer = SentimentAnalyzer()


# Pydantic models
class UserCreate(BaseModel):
    username: str
    email: str
    password: str


class MoodLogCreate(BaseModel):
    mood_score: float
    mood_label: str
    notes: Optional[str] = None


class ChatMessage(BaseModel):
    content: str
    session_id: Optional[str] = None


class ResourceResponse(BaseModel):
    id: int
    title: str
    description: str
    category: str
    url: str


# Initialize resources on startup
@app.on_event("startup")
def startup_event():
    db = next(get_db())
    init_resources(db)
    db.close()


# Health check
@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "Empatho API"}


# User endpoints
@app.post("/api/users/register")
def register_user(user: UserCreate, db: Session = Depends(get_db)):
    # Check if user exists
    existing_user = db.query(User).filter(
        (User.username == user.username) | (User.email == user.email)
    ).first()

    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")

    # Create user (simplified - in production, hash the password)
    new_user = User(
        username=user.username,
        email=user.email,
        hashed_password=user.password  # Should be hashed in production
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {"id": new_user.id, "username": new_user.username}


# Mood tracking endpoints
@app.post("/api/mood")
def log_mood(mood: MoodLogCreate, user_id: int = 1, db: Session = Depends(get_db)):
    mood_log = MoodLog(
        user_id=user_id,
        mood_score=mood.mood_score,
        mood_label=mood.mood_label,
        notes=mood.notes
    )
    db.add(mood_log)
    db.commit()
    db.refresh(mood_log)

    # Get mood insight
    mood_history = db.query(MoodLog).filter(
        MoodLog.user_id == user_id
    ).order_by(MoodLog.timestamp.desc()).limit(7).all()

    insight = llm_service.generate_mood_insight(mood_history)

    return {
        "id": mood_log.id,
        "mood_score": mood_log.mood_score,
        "mood_label": mood_log.mood_label,
        "timestamp": mood_log.timestamp,
        "insight": insight
    }


@app.get("/api/mood/history")
def get_mood_history(user_id: int = 1, days: int = 7, db: Session = Depends(get_db)):
    since = datetime.utcnow() - timedelta(days=days)
    mood_logs = db.query(MoodLog).filter(
        MoodLog.user_id == user_id,
        MoodLog.timestamp >= since
    ).order_by(MoodLog.timestamp.desc()).all()

    return [{
        "id": log.id,
        "mood_score": log.mood_score,
        "mood_label": log.mood_label,
        "notes": log.notes,
        "timestamp": log.timestamp
    } for log in mood_logs]


@app.get("/api/mood/stats")
def get_mood_stats(user_id: int = 1, db: Session = Depends(get_db)):
    # Get last 30 days of mood data
    since = datetime.utcnow() - timedelta(days=30)
    mood_logs = db.query(MoodLog).filter(
        MoodLog.user_id == user_id,
        MoodLog.timestamp >= since
    ).all()

    if not mood_logs:
        return {
            "average_mood": 5.0,
            "trend": "stable",
            "most_common_mood": "neutral",
            "total_logs": 0
        }

    avg_mood = sum(log.mood_score for log in mood_logs) / len(mood_logs)

    # Calculate trend (simplified)
    if len(mood_logs) >= 2:
        recent_avg = sum(log.mood_score for log in mood_logs[:len(mood_logs) // 2]) / (len(mood_logs) // 2)
        older_avg = sum(log.mood_score for log in mood_logs[len(mood_logs) // 2:]) / (
                    len(mood_logs) - len(mood_logs) // 2)

        if recent_avg > older_avg + 0.5:
            trend = "improving"
        elif recent_avg < older_avg - 0.5:
            trend = "declining"
        else:
            trend = "stable"
    else:
        trend = "insufficient_data"

    # Most common mood
    mood_counts = {}
    for log in mood_logs:
        mood_counts[log.mood_label] = mood_counts.get(log.mood_label, 0) + 1
    most_common_mood = max(mood_counts, key=mood_counts.get) if mood_counts else "neutral"

    return {
        "average_mood": round(avg_mood, 2),
        "trend": trend,
        "most_common_mood": most_common_mood,
        "total_logs": len(mood_logs)
    }


# Chat endpoints
@app.post("/api/chat")
def chat(message: ChatMessage, user_id: int = 1, db: Session = Depends(get_db)):
    # Create or get session
    session_id = message.session_id or str(uuid.uuid4())

    # Analyze sentiment
    sentiment = sentiment_analyzer.analyze_sentiment(message.content)
    is_crisis = sentiment_analyzer.detect_crisis(message.content)
    detected_mood = sentiment_analyzer.detect_mood(message.content)

    # Get user's mood context
    mood_history = db.query(MoodLog).filter(
        MoodLog.user_id == user_id
    ).order_by(MoodLog.timestamp.desc()).limit(5).all()
    mood_context = sentiment_analyzer.get_mood_context(mood_history)

    # Get or create conversation
    conversation = db.query(Conversation).filter(
        Conversation.session_id == session_id,
        Conversation.user_id == user_id
    ).first()

    if not conversation:
        conversation = Conversation(
            user_id=user_id,
            session_id=session_id
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    # Save user message
    user_message = Message(
        conversation_id=conversation.id,
        role="user",
        content=message.content,
        sentiment_score=sentiment['mood_score']
    )
    db.add(user_message)

    # Get conversation history
    recent_messages = db.query(Message).filter(
        Message.conversation_id == conversation.id
    ).order_by(Message.timestamp.desc()).limit(10).all()

    # Prepare messages for LLM
    llm_messages = [
        {"role": m.role, "content": m.content}
        for m in reversed(recent_messages)
    ]

    # Generate response
    response_content = llm_service.generate_response(
        llm_messages,
        mood_context=f"User mood trend: {mood_context}, Current mood: {detected_mood}",
        is_crisis=is_crisis
    )

    # Save assistant response
    assistant_message = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=response_content,
        sentiment_score=sentiment['mood_score']
    )
    db.add(assistant_message)
    db.commit()

    # Get relevant resources
    resources = []
    if detected_mood in ['anxious', 'depressed', 'stressed']:
        relevant_resources = db.query(Resource).filter(
            Resource.relevance_tags.contains(detected_mood)
        ).limit(2).all()
        resources = [
            ResourceResponse(
                id=r.id,
                title=r.title,
                description=r.description,
                category=r.category,
                url=r.url
            ) for r in relevant_resources
        ]

    return {
        "response": response_content,
        "session_id": session_id,
        "detected_mood": detected_mood,
        "is_crisis": is_crisis,
        "resources": resources,
        "sentiment_score": sentiment['mood_score']
    }


@app.get("/api/chat/history/{session_id}")
def get_chat_history(session_id: str, user_id: int = 1, db: Session = Depends(get_db)):
    conversation = db.query(Conversation).filter(
        Conversation.session_id == session_id,
        Conversation.user_id == user_id
    ).first()

    if not conversation:
        return []

    messages = db.query(Message).filter(
        Message.conversation_id == conversation.id
    ).order_by(Message.timestamp).all()

    return [{
        "role": m.role,
        "content": m.content,
        "timestamp": m.timestamp,
        "sentiment_score": m.sentiment_score
    } for m in messages]


# Resources endpoints
@app.get("/api/resources")
def get_resources(category: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Resource)
    if category:
        query = query.filter(Resource.category == category)

    resources = query.all()
    return [
        ResourceResponse(
            id=r.id,
            title=r.title,
            description=r.description,
            category=r.category,
            url=r.url
        ) for r in resources
    ]


@app.get("/api/resources/search")
def search_resources(query: str, db: Session = Depends(get_db)):
    resources = db.query(Resource).filter(
        (Resource.title.contains(query)) |
        (Resource.description.contains(query)) |
        (Resource.relevance_tags.contains(query))
    ).all()

    return [
        ResourceResponse(
            id=r.id,
            title=r.title,
            description=r.description,
            category=r.category,
            url=r.url
        ) for r in resources
    ]


# WebSocket for real-time chat
@app.websocket("/ws/chat/{session_id}")
async def websocket_chat(websocket: WebSocket, session_id: str):
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)

            # Process message
            sentiment = sentiment_analyzer.analyze_sentiment(message_data['content'])
            is_crisis = sentiment_analyzer.detect_crisis(message_data['content'])
            detected_mood = sentiment_analyzer.detect_mood(message_data['content'])

            # Generate response
            response = llm_service.generate_response(
                [{"role": "user", "content": message_data['content']}],
                mood_context=f"Current mood: {detected_mood}",
                is_crisis=is_crisis
            )

            await websocket.send_json({
                "response": response,
                "detected_mood": detected_mood,
                "is_crisis": is_crisis,
                "sentiment_score": sentiment['mood_score']
            })
    except WebSocketDisconnect:
        pass


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)