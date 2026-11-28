import os
from google import genai

# Option 1: Reads GEMINI_API_KEY from your environment variables
# Option 2: Replace os.environ.get(...) with "YOUR_API_KEY" directly for a quick test
api_key = os.environ.get("GEMINI_API_KEY") or "PASTE_YOUR_API_KEY_HERE"

client = genai.Client(api_key=api_key)

try:
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents="Reply with 'API is working!' in 4 words.",
    )
    print("Success:", response.text)
except Exception as e:
    print("API Error:", e)