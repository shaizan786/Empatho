from typing import List, Dict
import ollama
from dotenv import load_dotenv

load_dotenv()


class LLMService:
    def __init__(self):
        self.model = "llama3"
        self.max_history_tokens = 6000
        self.max_response_tokens = 1000
        self.system_prompt = """You are Empatho, a compassionate and professional mental health support companion.

Your role is to:
- Provide empathetic, non-judgmental support
- Help users understand and process their emotions
- Suggest coping strategies when appropriate
- Recognize crisis situations and direct to professional help
- Remember context from the conversation to provide personalized support
- Always maintain a warm, supportive tone

Important guidelines:
- You are NOT a replacement for professional mental health care
- Always encourage professional help for serious concerns
- Maintain appropriate boundaries
- Respect user privacy and confidentiality
- Be culturally sensitive and inclusive
- Remember important details the user shares to build rapport
"""

    def _truncate_messages(self, messages: List[Dict], max_messages: int = 20) -> List[Dict]:
        """
        Intelligently truncate conversation history to fit within context window.
        Keeps the most recent messages as they're most relevant.
        """
        if len(messages) <= max_messages:
            return messages
        return messages[-max_messages:]

    def _build_conversation_summary(self, messages: List[Dict]) -> str:
        """
        Create a summary of older messages to preserve context without using too many tokens.
        """
        if len(messages) <= 10:
            return ""

        older_messages = messages[:-10]
        user_concerns = []

        for msg in older_messages:
            if msg["role"] == "user":
                user_concerns.append(msg["content"][:100])

        if user_concerns:
            summary = "Earlier in conversation, user mentioned: " + "; ".join(user_concerns[:3])
            return summary
        return ""

    def generate_response(self, messages: List[Dict], mood_context: str = None, is_crisis: bool = False) -> str:
        """
        Generate response with proper context management and error handling.
        """
        if is_crisis:
            return """I'm deeply concerned about what you're sharing. Your life has value, and there are people who want to help you right now.

**Immediate Support:**
- National Suicide Prevention Lifeline: 988 (24/7)
- Crisis Text Line: Text HOME to 741741
- International: https://findahelpline.com

Please reach out to one of these services immediately. They have trained counselors ready to support you. Would you like me to help you find additional local resources?"""

        try:
            context_prompt = self.system_prompt

            # Add conversation summary for long conversations
            if len(messages) > 10:
                summary = self._build_conversation_summary(messages)
                if summary:
                    context_prompt += f"\n\nConversation summary: {summary}"

            if mood_context:
                context_prompt += f"\n\nUser mood context: {mood_context}"

            # Truncate messages to prevent context overflow
            truncated_messages = self._truncate_messages(messages, max_messages=15)

            # Build conversation with system prompt
            conversation = [
                {"role": "system", "content": context_prompt}
            ]
            conversation.extend(truncated_messages)

            # Call Ollama with proper configuration
            response = ollama.chat(
                model=self.model,
                messages=conversation,
                options={
                    "temperature": 0.7,
                    "num_predict": self.max_response_tokens,
                    "num_ctx": 8192,  # Increased context window
                    "repeat_penalty": 1.1,
                    "top_k": 40,
                    "top_p": 0.9
                }
            )

            return response["message"]["content"]

        except Exception as e:
            error_msg = str(e).lower()

            # Handle specific error cases with fallback
            if "context" in error_msg or "token" in error_msg:
                try:
                    reduced_messages = self._truncate_messages(messages, max_messages=8)
                    conversation = [
                        {"role": "system", "content": self.system_prompt},
                        *reduced_messages
                    ]

                    response = ollama.chat(
                        model=self.model,
                        messages=conversation,
                        options={
                            "temperature": 0.7,
                            "num_predict": 500,
                            "num_ctx": 4096
                        }
                    )

                    return response["message"]["content"]
                except:
                    pass

            print(f"LLMService error: {e}")
            return "I'm having trouble connecting right now. Please try again in a moment. If you're in crisis, please call 988 for immediate support."

    def generate_mood_insight(self, mood_logs) -> str:
        """
        Generate insights from mood history.
        """
        if not mood_logs:
            return "Start tracking your mood regularly to receive personalized insights."

        try:
            mood_summary = "Recent mood logs:\n"
            for log in mood_logs[:5]:
                mood_summary += f"- {log.mood_label} (score: {log.mood_score}/10)"
                if log.notes:
                    mood_summary += f": {log.notes[:50]}"
                mood_summary += "\n"

            messages = [
                {
                    "role": "system",
                    "content": "You are a compassionate mental health companion. Provide brief, supportive insights about mood patterns."
                },
                {
                    "role": "user",
                    "content": f"Please provide a brief, supportive insight about these mood logs:\n{mood_summary}"
                }
            ]

            response = ollama.chat(
                model=self.model,
                messages=messages,
                options={
                    "temperature": 0.7,
                    "num_predict": 200,
                    "num_ctx": 2048
                }
            )

            return response["message"]["content"]

        except Exception as e:
            print(f"Mood insight generation error: {e}")
            return "Thank you for tracking your mood. Keep monitoring your emotional patterns to gain better self-awareness."
