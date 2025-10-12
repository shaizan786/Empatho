from textblob import TextBlob


class SentimentAnalyzer:
    def __init__(self):
        self.crisis_keywords = [
            'suicide', 'kill myself', 'end it all', 'want to die',
            'no reason to live', 'better off dead', 'self harm'
        ]

        self.mood_keywords = {
            'happy': ['happy', 'joy', 'excited', 'great', 'wonderful', 'amazing'],
            'sad': ['sad', 'depressed', 'down', 'unhappy', 'miserable'],
            'anxious': ['anxious', 'worried', 'nervous', 'stressed', 'panic'],
            'angry': ['angry', 'frustrated', 'mad', 'furious', 'irritated']
        }

    def analyze_sentiment(self, text: str) -> dict:
        """Analyze sentiment of text using TextBlob"""
        blob = TextBlob(text)
        polarity = blob.sentiment.polarity  # -1 to 1

        # Convert to mood score (1-10)
        mood_score = ((polarity + 1) / 2) * 9 + 1

        return {
            'polarity': polarity,
            'mood_score': round(mood_score, 2)
        }

    def detect_crisis(self, text: str) -> bool:
        """Detect if text contains crisis indicators"""
        text_lower = text.lower()
        return any(keyword in text_lower for keyword in self.crisis_keywords)

    def detect_mood(self, text: str) -> str:
        """Detect primary mood from text"""
        text_lower = text.lower()

        mood_scores = {}
        for mood, keywords in self.mood_keywords.items():
            score = sum(1 for keyword in keywords if keyword in text_lower)
            mood_scores[mood] = score

        if max(mood_scores.values()) == 0:
            return 'neutral'

        return max(mood_scores, key=mood_scores.get)

    def get_mood_context(self, mood_logs) -> str:
        """Generate mood context from recent logs"""
        if not mood_logs:
            return "No recent mood data"

        recent_moods = [log.mood_label for log in mood_logs[:3]]
        avg_score = sum(log.mood_score for log in mood_logs) / len(mood_logs)

        if avg_score >= 7:
            trend = "generally positive"
        elif avg_score >= 4:
            trend = "mixed"
        else:
            trend = "concerning"

        return f"{trend} (recent: {', '.join(recent_moods)})"
