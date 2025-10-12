import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from .models import Base

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./empatho.db")

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_resources(db):
    from .models import Resource

    default_resources = [
        {
            "title": "Breathing Exercise for Anxiety",
            "description": "A simple 4-7-8 breathing technique to calm anxiety",
            "category": "exercise",
            "url": "https://www.healthline.com/health/4-7-8-breathing",
            "relevance_tags": "anxiety,stress,breathing,relaxation"
        },
        {
            "title": "National Suicide Prevention Lifeline",
            "description": "24/7 crisis support hotline",
            "category": "hotline",
            "url": "tel:988",
            "relevance_tags": "crisis,suicide,emergency,depression"
        },
        {
            "title": "Understanding Depression",
            "description": "Comprehensive guide to recognizing and managing depression",
            "category": "article",
            "url": "https://www.nimh.nih.gov/health/topics/depression",
            "relevance_tags": "depression,education,mental health"
        }
    ]

    existing = db.query(Resource).first()
    if not existing:
        for resource_data in default_resources:
            resource = Resource(**resource_data)
            db.add(resource)
        db.commit()
