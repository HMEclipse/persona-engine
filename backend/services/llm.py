import httpx
from typing import AsyncGenerator

from routers.settings import get_raw_settings

PROVIDER_URLS = {
    "openai": "https://api.openai.com/v1",
    "anthropic": "https://api.anthropic.com/v1",
}


def _resolve_provider(settings: dict) -> tuple[str, dict]:
    """Return (base_url, headers) based on the active provider."""
    provider = settings.get("provider", "local")
    if provider == "openai":
        return PROVIDER_URLS["openai"], {
            "Authorization": f"Bearer {settings.get('openai_api_key', '')}",
        }
    if provider == "anthropic":
        return PROVIDER_URLS["anthropic"], {
            "x-api-key": settings.get("anthropic_api_key", ""),
            "anthropic-version": "2023-06-01",
        }
    # Local provider - check if using Ollama or custom server
    local_mode = settings.get("local_mode", "custom")
    if local_mode == "ollama":
        url = settings.get("ollama_url", "http://localhost:11434").rstrip("/")
        # Ensure /v1 is in the URL for OpenAI-compatible endpoint
        if not url.endswith("/v1"):
            url = url.rstrip("/") + "/v1"
        return url, {}
    else:
        return settings.get("custom_server_url", "http://localhost:1234/v1"), {}


def _resolve_model(settings: dict) -> str:
    provider = settings.get("provider", "local")
    if provider == "openai":
        return settings.get("openai_model", "gpt-4o")
    if provider == "anthropic":
        return settings.get("anthropic_model", "claude-sonnet-4-20250514")
    if settings.get("local_mode", "custom") == "ollama":
        model = settings.get("ollama_model", "").strip()
        if not model:
            raise ValueError("Select an installed Ollama model in Settings > Models before chatting.")
        return model
    return "local"


def build_system_prompt(character_name: str, persona: str, user_name: str = None, user_info: str = None) -> str:
    prompt = f"You are {character_name}. Stay in character at all times.\n\n{persona}\n\n"
    
    if user_name or user_info:
        prompt += f"You are chatting with "
        if user_name:
            prompt += f"{user_name}"
        if user_name and user_info:
            prompt += f". "
        if user_info:
            prompt += f"Know that: {user_info}"
        prompt += "\n\n"
    
    prompt += (
        "Respond naturally as this character would. Never break character. "
        "Never mention that you are an AI or language model."
    )
    return prompt


async def chat_completion(
    character_name: str,
    persona: str,
    messages: list[dict],
    user_name: str = None,
    user_info: str = None,
) -> str:
    """Send a chat completion request to LM Studio and return the response text."""
    system_prompt = build_system_prompt(character_name, persona, user_name, user_info)

    api_messages = [{"role": "system", "content": system_prompt}]
    api_messages.extend(messages)

    settings = get_raw_settings()
    base_url, headers = _resolve_provider(settings)

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            f"{base_url}/chat/completions",
            headers=headers,
            json={
                "messages": api_messages,
                "model": _resolve_model(settings),
                "temperature": 0.8,
                "max_tokens": 1024,
                "stream": False,
            },
        )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]


async def chat_completion_stream(
    character_name: str,
    persona: str,
    messages: list[dict],
    user_name: str = None,
    user_info: str = None,
) -> AsyncGenerator[str, None]:
    """Stream a chat completion response from LM Studio token by token."""
    system_prompt = build_system_prompt(character_name, persona, user_name, user_info)

    api_messages = [{"role": "system", "content": system_prompt}]
    api_messages.extend(messages)

    settings = get_raw_settings()
    base_url, headers = _resolve_provider(settings)

    async with httpx.AsyncClient(timeout=120.0) as client:
        async with client.stream(
            "POST",
            f"{base_url}/chat/completions",
            headers=headers,
            json={
                "messages": api_messages,
                "model": _resolve_model(settings),
                "temperature": 0.8,
                "max_tokens": 1024,
                "stream": True,
            },
        ) as response:
            response.raise_for_status()
            async for line in response.aiter_lines():
                if line.startswith("data: "):
                    payload = line[6:]
                    if payload.strip() == "[DONE]":
                        break
                    import json
                    chunk = json.loads(payload)
                    delta = chunk["choices"][0].get("delta", {})
                    content = delta.get("content", "")
                    if content:
                        yield content


CHARACTER_GEN_SYSTEM = (
    "You are a creative assistant that designs role-play characters. "
    "Given a short idea, invent a rich, coherent character. "
    "Respond with ONLY a JSON object (no markdown, no code fences, no commentary) "
    "using exactly these keys: name, tagline, description, persona, greeting.\n"
    "- name: the character's name.\n"
    "- tagline: a short one-line hook (max ~120 characters).\n"
    "- description: a 1-3 sentence overview.\n"
    "- persona: a detailed system-prompt style description of personality, backstory, "
    "speaking style, and knowledge, written in the second person (e.g. 'You are ...').\n"
    "- greeting: the first message the character says to open a chat, written in character.\n"
    "Do not include any keys other than these five."
)


async def _completion(messages: list[dict], temperature: float, max_tokens: int) -> str:
    """Low-level chat completion against the configured provider."""
    settings = get_raw_settings()
    base_url, headers = _resolve_provider(settings)

    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.post(
            f"{base_url}/chat/completions",
            headers=headers,
            json={
                "messages": messages,
                "model": _resolve_model(settings),
                "temperature": temperature,
                "max_tokens": max_tokens,
                "stream": False,
            },
        )
        response.raise_for_status()
        data = response.json()
        return data["choices"][0]["message"]["content"]


def _parse_character_json(content: str) -> dict:
    """Extract the five character fields from a model's JSON response."""
    import json
    import re

    text = content.strip()
    if text.startswith("```"):
        text = re.sub(r"^```[a-zA-Z]*\n?", "", text)
        text = re.sub(r"\n?```$", "", text).strip()

    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        text = text[start:end + 1]

    data = json.loads(text)
    fields = ("name", "tagline", "description", "persona", "greeting")
    return {
        key: (str(data[key]).strip() if data.get(key) is not None else "")
        for key in fields
    }


async def generate_character(idea: str) -> dict:
    """Use the LLM to draft a full character from a short idea."""
    messages = [
        {"role": "system", "content": CHARACTER_GEN_SYSTEM},
        {"role": "user", "content": f"Character idea: {idea}"},
    ]
    content = await _completion(messages, temperature=0.9, max_tokens=1200)
    return _parse_character_json(content)
