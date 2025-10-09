from typing import List, Dict

import ollama
from dotenv import load_dotenv

load_dotenv()


class LLMService:
    def __init__(self):
        self.model = "llama3"   # you can use llama3:8b, llama3:70b, etc. if installed

        self.system_prompt = """You are Empatho, a compassionate and professional mental health support companion. 
        (your existing system prompt here...)"""

    def generate_response(self, messages: List[Dict], mood_context: str = None, is_crisis: bool = False):
        if is_crisis:
            return """I'm deeply concerned about what you're sharing. Your life has value...
            (your crisis response here...)"""

        context_prompt = self.system_prompt
        if mood_context:
            context_prompt += f"\n\nUser mood context: {mood_context}"

        # Build conversation history in Ollama format
        conversation = [
            {"role": "system", "content": context_prompt},
            *messages
        ]

        try:
            response = ollama.chat(
                model=self.model,
                messages=conversation,
                options={"temperature": 0.7, "num_predict": 500}
            )
            return response["message"]["content"]
        except Exception as e:
            print(f"LLMService error: {e}")
            return "I'm having trouble connecting right now. Please try again in a moment. If you're in crisis, please call 988 for immediate support."
