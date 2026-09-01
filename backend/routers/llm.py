import httpx
import asyncio
from fastapi import APIRouter, HTTPException
from typing import Optional

router = APIRouter(prefix="/api/llm", tags=["llm"])

# Curated models by VRAM tier
MODELS_BY_VRAM = {
    4: [
        {
            "name": "phi",
            "display_name": "Phi (2.7B)",
            "size_gb": 1.6,
            "speed": "Very Fast",
            "quality": "Good for quick responses",
            "pull_name": "phi:latest",
        },
        {
            "name": "neural-chat",
            "display_name": "Neural Chat (7B)",
            "size_gb": 4.1,
            "speed": "Fast",
            "quality": "Good general-purpose model",
            "pull_name": "neural-chat:latest",
        },
    ],
    8: [
        {
            "name": "mistral",
            "display_name": "Mistral (7B)",
            "size_gb": 4.1,
            "speed": "Fast",
            "quality": "Balanced, good for roleplay",
            "pull_name": "mistral:latest",
        },
        {
            "name": "neural-chat",
            "display_name": "Neural Chat (7B)",
            "size_gb": 4.1,
            "speed": "Fast",
            "quality": "Good general-purpose model",
            "pull_name": "neural-chat:latest",
        },
        {
            "name": "dolphin-mixtral",
            "display_name": "Dolphin Mixtral (8x7B)",
            "size_gb": 27,
            "speed": "Slower",
            "quality": "Very capable, requires high VRAM",
            "pull_name": "dolphin-mixtral:latest",
        },
    ],
    12: [
        {
            "name": "mistral",
            "display_name": "Mistral (7B)",
            "size_gb": 4.1,
            "speed": "Fast",
            "quality": "Balanced, good for roleplay",
            "pull_name": "mistral:latest",
        },
        {
            "name": "llama2",
            "display_name": "Llama 2 (13B)",
            "size_gb": 7.4,
            "speed": "Fast",
            "quality": "Excellent for creative writing",
            "pull_name": "llama2:latest",
        },
        {
            "name": "neural-chat",
            "display_name": "Neural Chat (7B)",
            "size_gb": 4.1,
            "speed": "Fast",
            "quality": "Good general-purpose model",
            "pull_name": "neural-chat:latest",
        },
    ],
    16: [
        {
            "name": "mistral",
            "display_name": "Mistral (7B)",
            "size_gb": 4.1,
            "speed": "Fast",
            "quality": "Balanced, good for roleplay",
            "pull_name": "mistral:latest",
        },
        {
            "name": "llama2",
            "display_name": "Llama 2 (13B)",
            "size_gb": 7.4,
            "speed": "Fast",
            "quality": "Excellent for creative writing",
            "pull_name": "llama2:latest",
        },
        {
            "name": "dolphin-mixtral",
            "display_name": "Dolphin Mixtral (8x7B)",
            "size_gb": 27,
            "speed": "Moderate",
            "quality": "Very capable, mixture of experts",
            "pull_name": "dolphin-mixtral:latest",
        },
    ],
    24: [
        {
            "name": "mistral",
            "display_name": "Mistral (7B)",
            "size_gb": 4.1,
            "speed": "Fast",
            "quality": "Balanced, good for roleplay",
            "pull_name": "mistral:latest",
        },
        {
            "name": "llama2",
            "display_name": "Llama 2 (13B)",
            "size_gb": 7.4,
            "speed": "Fast",
            "quality": "Excellent for creative writing",
            "pull_name": "llama2:latest",
        },
        {
            "name": "dolphin-mixtral",
            "display_name": "Dolphin Mixtral (8x7B)",
            "size_gb": 27,
            "speed": "Moderate",
            "quality": "Very capable, mixture of experts",
            "pull_name": "dolphin-mixtral:latest",
        },
        {
            "name": "yi",
            "display_name": "Yi (34B)",
            "size_gb": 19,
            "speed": "Slower",
            "quality": "Excellent reasoning and creativity",
            "pull_name": "yi:latest",
        },
    ],
}


async def _call_ollama(method: str, endpoint: str, json_data: dict = None, timeout: int = 30):
    """Call the Ollama API."""
    base_url = "http://ollama:11434"  # Docker internal URL
    url = f"{base_url}{endpoint}"
    
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            if method.upper() == "GET":
                response = await client.get(url)
            elif method.upper() == "POST":
                response = await client.post(url, json=json_data)
            elif method.upper() == "DELETE":
                response = await client.delete(url)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            return response.json() if response.text else None
    except httpx.ConnectError:
        raise HTTPException(status_code=503, detail="Ollama service not reachable")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ollama error: {str(e)}")


@router.get("/models/by-vram/{vram_gb}")
async def get_models_by_vram(vram_gb: int):
    """Get recommended models for a given VRAM amount."""
    if vram_gb not in MODELS_BY_VRAM:
        raise HTTPException(status_code=400, detail="Invalid VRAM value. Choose: 4, 8, 12, 16, or 24")
    return {"vram_gb": vram_gb, "models": MODELS_BY_VRAM[vram_gb]}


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
    """Start downloading a model. Returns a task ID for progress tracking."""
    model_name = body.get("model")
    if not model_name:
        raise HTTPException(status_code=400, detail="model field is required")
    
    # Validate model name is in our approved list
    approved = set()
    for models_list in MODELS_BY_VRAM.values():
        for model in models_list:
            approved.add(model["pull_name"])
    
    if model_name not in approved:
        raise HTTPException(status_code=400, detail=f"Model {model_name} not approved")
    
    try:
        # Ollama pull is a streaming operation. We'll start it async.
        # For now, return success. Frontend will poll progress.
        await _call_ollama("POST", "/api/pull", {"name": model_name}, timeout=300)
        return {"status": "success", "model": model_name}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to pull model: {str(e)}")


@router.delete("/delete/{model_name}")
async def delete_model(model_name: str):
    """Delete an installed model."""
    try:
        # URL decode the model name
        import urllib.parse
        decoded_name = urllib.parse.unquote(model_name)
        
        await _call_ollama("DELETE", "/api/delete", {"name": decoded_name})
        return {"status": "success", "model": decoded_name}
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
        if e.status_code == 503:
            return {"running": False, "model_count": 0, "models": []}
        raise
    except Exception:
        return {"running": False, "model_count": 0, "models": []}
