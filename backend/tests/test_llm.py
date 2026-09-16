import asyncio
import json

import httpx
import pytest
from fastapi import HTTPException

from routers import llm
from services.llm import _resolve_model, _resolve_provider

MODEL_TAG = "qwen2.5:7b-instruct-q4_K_M"


@pytest.fixture
def mock_ollama(monkeypatch):
    client_type = httpx.AsyncClient
    monkeypatch.setattr(llm, "get_raw_settings", lambda: {"ollama_url": "http://localhost:11434/v1/"})

    def install(handler):
        transport = httpx.MockTransport(handler)
        monkeypatch.setattr(
            llm.httpx, "AsyncClient",
            lambda **kwargs: client_type(transport=transport, **kwargs),
        )

    return install


def test_pull_requests_a_single_json_response(mock_ollama):
    def handler(request):
        payload = json.loads(request.content)
        if payload.get("stream") is False:
            return httpx.Response(200, json={"status": "success"})
        return httpx.Response(200, text='{"status":"pulling manifest"}\n{"status":"success"}\n')

    mock_ollama(handler)
    result = asyncio.run(llm.pull_model({"model": MODEL_TAG}))
    assert result["status"] == "success"


def test_upstream_error_is_not_reported_as_success(mock_ollama):
    mock_ollama(lambda request: httpx.Response(404, json={"error": "model not found"}))
    with pytest.raises(HTTPException) as error:
        asyncio.run(llm._call_ollama("GET", "/api/tags"))
    assert error.value.status_code == 502
    assert "model not found" in error.value.detail


def test_delete_sends_model_in_request_body(mock_ollama):
    def handler(request):
        assert request.method == "DELETE"
        assert json.loads(request.content) == {"model": "mistral:latest"}
        return httpx.Response(200)

    mock_ollama(handler)
    result = asyncio.run(llm.delete_model("mistral:latest"))
    assert result["status"] == "success"


@pytest.mark.parametrize("vram", llm.VRAM_OPTIONS)
def test_vram_filter_only_returns_models_that_fit(vram):
    result = asyncio.run(llm.get_models_by_vram(vram))
    models = result["models"]
    assert models
    assert all(model["min_vram_gb"] <= vram for model in models)
    assert all(model["size_gb"] < model["min_vram_gb"] for model in models)
    assert {model["pull_name"] for model in models} == {
        model["pull_name"] for model in llm.MODEL_CATALOG if model["min_vram_gb"] <= vram
    }
    assert len({model["pull_name"] for model in models}) == len(models)


def test_small_gpu_excludes_larger_variants():
    models = asyncio.run(llm.get_models_by_vram(8))["models"]
    assert {model["pull_name"] for model in models} == {
        "llama3.2:3b-instruct-q4_K_M", MODEL_TAG,
    }


def test_invalid_vram_is_rejected():
    with pytest.raises(HTTPException) as error:
        asyncio.run(llm.get_models_by_vram(6))
    assert error.value.status_code == 400


@pytest.mark.parametrize("model", [None, [], "unknown:latest"])
def test_unapproved_pull_is_rejected(model):
    with pytest.raises(HTTPException) as error:
        asyncio.run(llm.pull_model({"model": model}))
    assert error.value.status_code == 400


def test_configured_url_is_shared(mock_ollama):
    def handler(request):
        assert str(request.url) == "http://localhost:11434/api/tags"
        return httpx.Response(200, json={"models": []})

    mock_ollama(handler)
    assert asyncio.run(llm.get_ollama_status())["running"] is True


def test_chat_uses_selected_ollama_tag():
    assert _resolve_model({"provider": "local", "local_mode": "ollama", "ollama_model": MODEL_TAG}) == MODEL_TAG
    assert _resolve_model({"provider": "local", "local_mode": "custom"}) == "local"
    with pytest.raises(ValueError, match="Select an installed Ollama model"):
        _resolve_model({"provider": "local", "local_mode": "ollama"})


@pytest.mark.parametrize("url", ["http://localhost:11434", "http://localhost:11434/", "http://localhost:11434/v1", "http://localhost:11434/v1/"])
def test_chat_normalizes_ollama_url(url):
    base_url, headers = _resolve_provider({"provider": "local", "local_mode": "ollama", "ollama_url": url})
    assert base_url == "http://localhost:11434/v1"
    assert headers == {}


@pytest.mark.parametrize("payload, expected", [
    ('{"status":"pulling","completed":5,"total":10}\n{"status":"success"}\n', "success"),
    ('{"error":"disk full"}\n', "disk full"),
    ('{"status":"pulling"}\n', "before completion"),
    ('not json\n', "invalid download progress"),
])
def test_streamed_download_events(mock_ollama, payload, expected):
    def handler(request):
        assert json.loads(request.content) == {"model": MODEL_TAG, "stream": True}
        return httpx.Response(200, text=payload)

    mock_ollama(handler)

    async def collect():
        response = await llm.pull_model({"model": MODEL_TAG, "stream": True})
        return [json.loads(event) async for event in response.body_iterator]

    events = asyncio.run(collect())
    assert expected in events[-1].get("error", events[-1].get("status", ""))


def test_connection_failure_has_actionable_status(mock_ollama):
    def handler(request):
        raise httpx.ConnectError("unreachable", request=request)

    mock_ollama(handler)
    status = asyncio.run(llm.get_ollama_status())
    assert status["running"] is False
    assert "saved Ollama URL" in status["detail"]