import json
import os
import uuid
from datetime import datetime, timedelta
from typing import Optional
from collections import Counter
import statistics

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from .db import get_db, init_resources
from .llm import LLMService
from .models import User, MoodLog, Conversation, Message, Resource, Goal
from .sentiment import SentimentAnalyzer

load_dotenv()

app = FastAPI(title="Empatho API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(","),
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


class GoalCreate(BaseModel):
    title: str
    category: str
    target_date: str


class GoalUpdate(BaseModel):
    progress: int


# Startup event
@app.on_event("startup")
def startup_event():
    db = next(get_db())
    init_resources(db)


# User endpoints
@app.post("/api/users")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    db_user = User(
        username=user.username,
        email=user.email,
        hashed_password=user.password  # In production, hash this!
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    return {"id": db_user.id, "username": db_user.username}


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

    # Generate insight
    recent_moods = db.query(MoodLog).filter(
        MoodLog.user_id == user_id
    ).order_by(MoodLog.timestamp.desc()).limit(5).all()

    insight = llm_service.generate_mood_insight(recent_moods)

    return {
        "id": mood_log.id,
        "mood_score": mood_log.mood_score,
        "mood_label": mood_log.mood_label,
        "insight": insight
    }


@app.get("/api/mood/history")
def get_mood_history(user_id: int = 1, days: int = 7, db: Session = Depends(get_db)):
    since = datetime.utcnow() - timedelta(days=days)
    mood_logs = db.query(MoodLog).filter(
        MoodLog.user_id == user_id,
        MoodLog.timestamp >= since
    ).order_by(MoodLog.timestamp.asc()).all()

    return [
        {
            "id": log.id,
            "date": log.timestamp.strftime("%Y-%m-%d"),
            "mood_score": log.mood_score,
            "mood_label": log.mood_label,
            "notes": log.notes
        }
        for log in mood_logs
    ]


@app.get("/api/mood/stats")
def get_mood_stats(user_id: int = 1, days: int = 30, db: Session = Depends(get_db)):
    since = datetime.utcnow() - timedelta(days=days)
    mood_logs = db.query(MoodLog).filter(
        MoodLog.user_id == user_id,
        MoodLog.timestamp >= since
    ).all()

    if not mood_logs:
        return {
            "average_mood": 0,
            "mood_trend": "stable",
            "most_common_mood": None,
            "total_logs": 0
        }

    scores = [log.mood_score for log in mood_logs]
    moods = [log.mood_label for log in mood_logs]

    avg_mood = sum(scores) / len(scores)
    most_common = Counter(moods).most_common(1)[0][0]

    # Calculate trend
    if len(scores) > 1:
        recent_avg = sum(scores[:len(scores) // 2]) / (len(scores) // 2)
        older_avg = sum(scores[len(scores) // 2:]) / (len(scores) - len(scores) // 2)
        trend = "improving" if recent_avg > older_avg else "declining" if recent_avg < older_avg else "stable"
    else:
        trend = "stable"

    return {
        "average_mood": round(avg_mood, 2),
        "mood_trend": trend,
        "most_common_mood": most_common,
        "total_logs": len(mood_logs)
    }


# Chat endpoints
@app.post("/api/chat")
def chat(message: ChatMessage, user_id: int = 1, db: Session = Depends(get_db)):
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
    db.commit()

    # Get conversation history - INCREASED to 20 messages
    recent_messages = db.query(Message).filter(
        Message.conversation_id == conversation.id
    ).order_by(Message.timestamp.desc()).limit(20).all()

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


# Resources endpoints
@app.get("/api/resources")
def get_resources(category: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Resource)
    if category:
        query = query.filter(Resource.category == category)
    resources = query.all()

    return [
        {
            "id": r.id,
            "title": r.title,
            "description": r.description,
            "category": r.category,
            "url": r.url
        }
        for r in resources
    ]


# Goals endpoints
@app.get("/api/goals")
def get_goals(user_id: int = 1, db: Session = Depends(get_db)):
    goals = db.query(Goal).filter(Goal.user_id == user_id).all()

    return [
        {
            "id": g.id,
            "title": g.title,
            "category": g.category,
            "target_date": g.target_date.isoformat(),
            "progress": g.progress,
            "completed": g.completed
        }
        for g in goals
    ]


@app.post("/api/goals")
def create_goal(goal: GoalCreate, user_id: int = 1, db: Session = Depends(get_db)):
    new_goal = Goal(
        user_id=user_id,
        title=goal.title,
        category=goal.category,
        target_date=datetime.fromisoformat(goal.target_date)
    )
    db.add(new_goal)
    db.commit()
    db.refresh(new_goal)

    return {"id": new_goal.id, "message": "Goal created successfully"}


@app.patch("/api/goals/{goal_id}/progress")
def update_goal_progress(goal_id: int, update: GoalUpdate, db: Session = Depends(get_db)):
    goal = db.query(Goal).filter(Goal.id == goal_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    goal.progress = update.progress
    if update.progress >= 100:
        goal.completed = True

    db.commit()
    return {"message": "Progress updated successfully"}


# Dashboard endpoints
@app.get("/api/dashboard/overview")
def get_dashboard_overview(user_id: int = 1, days: int = 30, db: Session = Depends(get_db)):
    since = datetime.utcnow() - timedelta(days=days)

    # Get mood logs
    mood_logs = db.query(MoodLog).filter(
        MoodLog.user_id == user_id,
        MoodLog.timestamp >= since
    ).order_by(MoodLog.timestamp.desc()).all()

    # Get conversations
    conversations = db.query(Conversation).filter(
        Conversation.user_id == user_id,
        Conversation.timestamp >= since
    ).all()

    # Get goals
    goals = db.query(Goal).filter(Goal.user_id == user_id).all()
    goals_completed = sum(1 for g in goals if g.completed)
    total_goals = len(goals)
    goal_completion_rate = int((goals_completed / total_goals * 100)) if total_goals > 0 else 0

    # Calculate wellness score
    wellness_score = calculate_wellness_score(mood_logs, conversations, goals)

    # Mood statistics
    if mood_logs:
        avg_mood = statistics.mean([log.mood_score for log in mood_logs])
        mood_change = calculate_mood_change(mood_logs, days)

        mood_counts = Counter([log.mood_label for log in mood_logs])
        mood_distribution = [
            {"name": mood, "value": count}
            for mood, count in mood_counts.most_common()
        ]

        streak = calculate_streak(mood_logs)
    else:
        avg_mood = 0
        mood_change = 0
        mood_distribution = []
        streak = 0

    # Mood history for chart
    mood_history = [
        {
            "date": log.timestamp.strftime("%Y-%m-%d"),
            "mood_score": log.mood_score
        }
        for log in reversed(mood_logs[:30])
    ]

    # Activity heatmap
    activity_heatmap = generate_activity_heatmap(mood_logs, days)

    # Chat statistics
    chat_sessions = len(conversations)

    # Recent activities
    recent_activities = []
    for log in mood_logs[:5]:
        recent_activities.append({
            "type": "mood",
            "title": f"Logged mood: {log.mood_label}",
            "description": f"Mood score: {log.mood_score}/10",
            "timestamp": log.timestamp
        })

    for conv in conversations[:3]:
        message_count = db.query(Message).filter(
            Message.conversation_id == conv.id
        ).count()
        recent_activities.append({
            "type": "chat",
            "title": "Chat session",
            "description": f"{message_count} messages exchanged",
            "timestamp": conv.timestamp
        })

    recent_activities.sort(key=lambda x: x["timestamp"], reverse=True)
    recent_activities = recent_activities[:10]

    # Generate insights
    insights = generate_insights(mood_logs, conversations, goals)

    return {
        "wellness_score": wellness_score,
        "mood_score": int((avg_mood / 10) * 100) if avg_mood else 0,
        "consistency_score": int((streak / 30) * 100) if streak else 0,
        "goal_score": goal_completion_rate,
        "engagement_score": min(100, int((chat_sessions / days) * 100)),
        "average_mood": round(avg_mood, 1) if avg_mood else 0,
        "mood_change": mood_change,
        "total_logs": len(mood_logs),
        "streak": streak,
        "chat_sessions": chat_sessions,
        "avg_session_length": 0,
        "goals_completed": goals_completed,
        "total_goals": total_goals,
        "goal_completion_rate": goal_completion_rate,
        "mood_distribution": mood_distribution,
        "mood_history": mood_history,
        "activity_heatmap": activity_heatmap,
        "recent_activities": recent_activities,
        "insights": insights
    }


def calculate_wellness_score(mood_logs, conversations, goals):
    """Calculate overall wellness score (0-100)"""
    if not mood_logs:
        return 50

    avg_mood = statistics.mean([log.mood_score for log in mood_logs])
    mood_factor = (avg_mood / 10) * 40

    consistency = min(100, (len(mood_logs) / 30) * 100)
    consistency_factor = (consistency / 100) * 30

    engagement = min(100, len(conversations) * 10)
    engagement_factor = (engagement / 100) * 20

    goal_factor = 0
    if goals:
        completed = sum(1 for g in goals if g.completed)
        goal_factor = (completed / len(goals)) * 10

    return int(mood_factor + consistency_factor + engagement_factor + goal_factor)


def calculate_mood_change(mood_logs, days):
    """Calculate percentage change in mood"""
    if len(mood_logs) < 2:
        return 0

    midpoint = len(mood_logs) // 2
    recent_avg = statistics.mean([log.mood_score for log in mood_logs[:midpoint]])
    older_avg = statistics.mean([log.mood_score for log in mood_logs[midpoint:]])

    if older_avg == 0:
        return 0

    change = ((recent_avg - older_avg) / older_avg) * 100
    return round(change, 1)


def calculate_streak(mood_logs):
    """Calculate current logging streak in days"""
    if not mood_logs:
        return 0

    streak = 1
    current_date = mood_logs[0].timestamp.date()

    for log in mood_logs[1:]:
        log_date = log.timestamp.date()
        if (current_date - log_date).days == 1:
            streak += 1
            current_date = log_date
        else:
            break

    return streak


def generate_activity_heatmap(mood_logs, days):
    """Generate activity heatmap data"""
    activity_map = {}
    for log in mood_logs:
        date_key = log.timestamp.strftime("%Y-%m-%d")
        activity_map[date_key] = activity_map.get(date_key, 0) + 1

    heatmap_data = []
    for i in range(days):
        date = (datetime.utcnow() - timedelta(days=i)).strftime("%Y-%m-%d")
        heatmap_data.append({
            "date": date,
            "value": activity_map.get(date, 0)
        })

    return heatmap_data


def generate_insights(mood_logs, conversations, goals):
    """Generate personalized insights"""
    insights = []

    if not mood_logs:
        insights.append({
            "title": "Start Your Journey",
            "description": "Begin tracking your mood daily to understand your emotional patterns better."
        })
        return insights

    if len(mood_logs) >= 7:
        recent_avg = statistics.mean([log.mood_score for log in mood_logs[:7]])
        if recent_avg >= 7:
            insights.append({
                "title": "Positive Trend Detected",
                "description": "Your mood has been consistently positive this week. Keep up the great work!"
            })
        elif recent_avg <= 4:
            insights.append({
                "title": "Challenging Week",
                "description": "It looks like this week has been tough. Consider reaching out to a professional for support."
            })

    streak = calculate_streak(mood_logs)
    if streak >= 7:
        insights.append({
            "title": f"Amazing Streak! {streak} Days",
            "description": "You're building a strong habit of self-reflection. Consistency is key!"
        })

    if len(conversations) > 10:
        insights.append({
            "title": "Active Engagement",
            "description": "You're actively using our chat support. This shows great commitment to your mental health."
        })

    if goals:
        completed = sum(1 for g in goals if g.completed)
        if completed > 0:
            insights.append({
                "title": f"{completed} Goals Achieved!",
                "description": "Celebrating your progress on your wellness journey!"
            })

    return insights[:5]


@app.get("/api/export")
def export_user_data(user_id: int = 1, days: int = 30, db: Session = Depends(get_db)):
    """Export user data as JSON"""
    since = datetime.utcnow() - timedelta(days=days)

    mood_logs = db.query(MoodLog).filter(
        MoodLog.user_id == user_id,
        MoodLog.timestamp >= since
    ).all()

    conversations = db.query(Conversation).filter(
        Conversation.user_id == user_id,
        Conversation.timestamp >= since
    ).all()

    export_data = {
        "export_date": datetime.utcnow().isoformat(),
        "user_id": user_id,
        "date_range": {
            "from": since.isoformat(),
            "to": datetime.utcnow().isoformat()
        },
        "mood_logs": [
            {
                "date": log.timestamp.isoformat(),
                "mood_label": log.mood_label,
                "mood_score": log.mood_score,
                "notes": log.notes
            }
            for log in mood_logs
        ],
        "conversations": [
            {
                "session_id": conv.session_id,
                "date": conv.timestamp.isoformat(),
                "message_count": db.query(Message).filter(
                    Message.conversation_id == conv.id
                ).count()
            }
            for conv in conversations
        ]
    }

    return JSONResponse(content=export_data)


@app.get("/")
def root():
    return {"message": "Empatho API is running"}
