from openai import OpenAI
from typing import List, Dict
import os
from dotenv import load_dotenv

load_dotenv()


class LLMService:
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        if not self.api_key:
            raise ValueError("OPENAI_API_KEY not found in environment variables.")

        self.client = OpenAI(api_key=self.api_key)
        self.model = "gpt-5"

        self.system_prompt = """You are Empatho, a compassionate and professional mental health support companion. 
        (your existing system prompt here...)"""

    def generate_response(self, messages: List[Dict], mood_context: str = None, is_crisis: bool = False):
        if is_crisis:
            return """I'm deeply concerned about what you're sharing. Your life has value...
            (your crisis response here...)"""

        context_prompt = self.system_prompt
        if mood_context:
            context_prompt += f"\n\nUser mood context: {mood_context}"

        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "system", "content": context_prompt},
                    *messages
                ],
                temperature=0.7,
                max_tokens=500
            )
            return response.choices[0].message.content
        except Exception as e:
            # 👇 log the real error
            print(f"LLMService error: {e}")
            return "I'm having trouble connecting right now. Please try again in a moment. If you're in crisis, please call 988 for immediate support."
