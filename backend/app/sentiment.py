from textblob import TextBlob
import re


class SentimentAnalyzer:
    def __init__(self):
        self.crisis_keywords = [
            'suicide', 'kill myself', 'end it all', 'not worth living',
            'harm myself', 'self-harm', 'cutting', 'overdose'
        ]

        self.mood_keywords = {
            'anxious': ['anxious', 'worried', 'nervous', 'panic', 'scared', 'fear'],
            'depressed': ['depressed', 'sad', 'hopeless', 'worthless', 'empty', 'numb'],
            'angry': ['angry', 'frustrated', 'mad', 'irritated', 'annoyed'],
            'happy': ['happy', 'good', 'great', 'excited', 'joyful', 'content'],
            'stressed': ['stressed', 'overwhelmed', 'pressure', 'tense', 'burden']
        }

    def analyze_sentiment(self, text):
        """Analyze sentiment of text using TextBlob"""
        blob = TextBlob(text)
        polarity = blob.sentiment.polarity  # -1 to 1
        subjectivity = blob.sentiment.subjectivity  # 0 to 1

        # Convert polarity to mood score (1-10)
        mood_score = (polarity + 1) * 5

        return {
            'polarity': polarity,
            'subjectivity': subjectivity,
            'mood_score': mood_score
        }

    def detect_crisis(self, text):
        """Check if text contains crisis keywords"""
        text_lower = text.lower()
        for keyword in self.crisis_keywords:
            if keyword in text_lower:
                return True
        return False

    def detect_mood(self, text):
        """Detect primary mood from text"""
        text_lower = text.lower()
        mood_scores = {}

        for mood, keywords in self.mood_keywords.items():
            score = sum(1 for keyword in keywords if keyword in text_lower)
            if score > 0:
                mood_scores[mood] = score

        if mood_scores:
            return max(mood_scores, key=mood_scores.get)
        return 'neutral'

    def get_mood_context(self, mood_history):
        """Analyze mood trends from history"""
        if not mood_history:
            return "neutral"

        recent_moods = mood_history[-5:]  # Last 5 mood entries
        avg_score = sum(m.mood_score for m in recent_moods) / len(recent_moods)

        if avg_score < 3:
            return "concerning_low"
        elif avg_score < 5:
            return "below_average"
        elif avg_score < 7:
            return "stable"
        else:
            return "positive"