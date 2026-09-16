import httpx
import json
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from routers.settings import get_raw_settings

router = APIRouter(prefix="/api/llm", tags=["llm"])

VRAM_OPTIONS = (4, 8, 12, 16, 24)
MODEL_CATALOG = [
    {
        "name": "llama3.2", "display_name": "Llama 3.2 3B",
        "pull_name": "llama3.2:3b-instruct-q4_K_M",
        "size_gb": 2.0, "min_vram_gb": 4, "quantization": "Q4_K_M",
        "specialty": "Lightweight dialogue", "speed": "Lightweight",
        "quality": "A compact starting point for casual character chats. Less nuance than the larger models.",
    },
    {
        "name": "qwen2.5", "display_name": "Qwen 2.5 7B",
        "pull_name": "qwen2.5:7b-instruct-q4_K_M",
        "size_gb": 4.7, "min_vram_gb": 8, "quantization": "Q4_K_M",
        "specialty": "Everyday roleplay", "speed": "Balanced",
        "quality": "A balanced choice for persona instructions, multilingual dialogue, and structured character drafts.",
    },
    {
        "name": "gemma3", "display_name": "Gemma 3 12B",
        "pull_name": "gemma3:12b-it-q4_K_M",
        "size_gb": 8.1, "min_vram_gb": 12, "quantization": "Q4_K_M",
        "specialty": "Richer dialogue", "speed": "More demanding",
        "quality": "A larger conversational alternative for varied voices and multilingual scenes. Requires Ollama 0.6+.",
    },
    {
        "name": "qwen2.5", "display_name": "Qwen 2.5 14B",
        "pull_name": "qwen2.5:14b-instruct-q4_K_M",
        "size_gb": 9.0, "min_vram_gb": 16, "quantization": "Q4_K_M",
        "specialty": "Detailed personas", "speed": "More demanding",
        "quality": "More capacity for layered character instructions and long-form writing, with reliable JSON drafting.",
    },
    {
        "name": "gemma3", "display_name": "Gemma 3 27B",
        "pull_name": "gemma3:27b-it-q4_K_M",
        "size_gb": 17.0, "min_vram_gb": 24, "quantization": "Q4_K_M",
        "specialty": "Quality-first dialogue", "speed": "Most demanding",
        "quality": "The largest conversational option here, trading latency for more model capacity. Requires Ollama 0.6+.",
    },
]


def _ollama_url():
    return get_raw_settings()["ollama_url"].rstrip("/").removesuffix("/v1")


def _response_data(response):
    try:
        data = response.json() if response.content else {}
    except ValueError:
        raise HTTPException(status_code=502, detail="Ollama returned an invalid JSON response")
    if not isinstance(data, dict):
        raise HTTPException(status_code=502, detail="Ollama returned an unexpected response")
    if response.is_error or data.get("error"):
        raise HTTPException(status_code=502, detail=data.get("error") or f"Ollama returned HTTP {response.status_code}")
    return data


async def _call_ollama(method: str, endpoint: str, json_data: dict = None, timeout: int = 30):
    """Call the Ollama API."""
    url = f"{_ollama_url()}{endpoint}"
    
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            response = await client.request(method, url, json=json_data)
            return _response_data(response)
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Ollama timed out. Check the connection and try again.")
    except httpx.RequestError:
        raise HTTPException(status_code=503, detail="Ollama service not reachable. Check the saved Ollama URL and that Ollama is running.")


@router.get("/models/by-vram/{vram_gb}")
async def get_models_by_vram(vram_gb: int):
    """Get recommended models for a given VRAM amount."""
    if vram_gb not in VRAM_OPTIONS:
        raise HTTPException(status_code=400, detail="Invalid VRAM value. Choose: 4, 8, 12, 16, or 24")
    models = [model for model in MODEL_CATALOG if model["min_vram_gb"] <= vram_gb]
    return {"vram_gb": vram_gb, "models": list(reversed(models))}


@router.get("/installed")
async def get_installed_models():
    """Get list of installed models in Ollama."""
    try:
        data = await _call_ollama("GET", "/api/tags")
        models = data.get("models", [])
        return {
            "models": [
                {
                    "name": m["name"],
                    "size": m.get("size", 0),
                    "modified": m.get("modified_at", ""),
                }
                for m in models
            ]
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to list models: {str(e)}")


@router.post("/pull")
async def pull_model(body: dict):
    """Download an approved model and wait for Ollama to confirm completion."""
    model_name = body.get("model")
    if not isinstance(model_name, str) or not model_name.strip():
        raise HTTPException(status_code=400, detail="model field is required")
    
    approved = {model["pull_name"] for model in MODEL_CATALOG}
    
    if model_name not in approved:
        raise HTTPException(status_code=400, detail=f"Model {model_name} not approved")

    if body.get("stream") is True:
        return StreamingResponse(
            _pull_events(model_name), media_type="application/x-ndjson",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )
    
    try:
        result = await _call_ollama("POST", "/api/pull", {"model": model_name, "stream": False}, timeout=3600)
        if result.get("status") != "success":
            raise HTTPException(status_code=502, detail="Ollama did not confirm the download completed")
        return {"status": "success", "model": model_name}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to pull model: {str(e)}")


async def _pull_events(model_name):
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(120, connect=10)) as client:
            async with client.stream(
                "POST", f"{_ollama_url()}/api/pull",
                json={"model": model_name, "stream": True},
            ) as response:
                if response.is_error:
                    await response.aread()
                    _response_data(response)
                async for line in response.aiter_lines():
                    if not line.strip():
                        continue
                    event = json.loads(line)
                    if not isinstance(event, dict):
                        raise ValueError("Unexpected progress record")
                    yield json.dumps(event) + "\n"
                    if event.get("error") or event.get("status") == "success":
                        return
                yield json.dumps({"error": "Download connection ended before completion. Retry to resume."}) + "\n"
    except HTTPException as error:
        yield json.dumps({"error": error.detail}) + "\n"
    except httpx.TimeoutException:
        yield json.dumps({"error": "Download stalled. Check the connection and retry to resume."}) + "\n"
    except httpx.RequestError:
        yield json.dumps({"error": "Cannot reach Ollama. Check the saved Ollama URL and retry."}) + "\n"
    except ValueError:
        yield json.dumps({"error": "Ollama returned invalid download progress."}) + "\n"


@router.delete("/delete/{model_name:path}")
async def delete_model(model_name: str):
    """Delete an installed model."""
    try:
        await _call_ollama("DELETE", "/api/delete", {"model": model_name})
        return {"status": "success", "model": model_name}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete model: {str(e)}")


@router.get("/status")
async def get_ollama_status():
    """Check if Ollama is running and get its status."""
    try:
        data = await _call_ollama("GET", "/api/tags", timeout=5)
        models = data.get("models", [])
        return {
            "running": True,
            "model_count": len(models),
            "models": [m["name"] for m in models],
        }
    except HTTPException as e:
        return {"running": False, "model_count": 0, "models": [], "detail": e.detail}
    except Exception:
        return {"running": False, "model_count": 0, "models": []}
