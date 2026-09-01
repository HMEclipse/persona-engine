import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base, get_db
from main import app

# In-memory test database. StaticPool keeps a single shared connection so the
# schema created below stays visible across sessions/requests.
TEST_DATABASE_URL = "sqlite://"
engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def client():
    return TestClient(app)


SAMPLE_CHARACTER = {
    "name": "Sherlock Holmes",
    "tagline": "Consulting detective",
    "description": "The famous detective",
    "persona": "You are Sherlock Holmes, the brilliant detective of 221B Baker Street.",
    "greeting": "Ah, a new case! Do tell me the details.",
}


class TestCharacterCRUD:
    def test_create_character(self, client):
        res = client.post("/api/characters/", json=SAMPLE_CHARACTER)
        assert res.status_code == 201
        data = res.json()
        assert data["name"] == "Sherlock Holmes"
        assert data["persona"] == SAMPLE_CHARACTER["persona"]
        assert data["id"]

    def test_list_characters(self, client):
        client.post("/api/characters/", json=SAMPLE_CHARACTER)
        client.post("/api/characters/", json={**SAMPLE_CHARACTER, "name": "Watson"})
        res = client.get("/api/characters/")
        assert res.status_code == 200
        assert len(res.json()) == 2

    def test_get_character(self, client):
        create_res = client.post("/api/characters/", json=SAMPLE_CHARACTER)
        char_id = create_res.json()["id"]
        res = client.get(f"/api/characters/{char_id}")
        assert res.status_code == 200
        assert res.json()["name"] == "Sherlock Holmes"

    def test_get_character_not_found(self, client):
        res = client.get("/api/characters/nonexistent")
        assert res.status_code == 404

    def test_update_character(self, client):
        create_res = client.post("/api/characters/", json=SAMPLE_CHARACTER)
        char_id = create_res.json()["id"]
        res = client.patch(f"/api/characters/{char_id}", json={"name": "Sherlock Updated"})
        assert res.status_code == 200
        assert res.json()["name"] == "Sherlock Updated"

    def test_delete_character(self, client):
        create_res = client.post("/api/characters/", json=SAMPLE_CHARACTER)
        char_id = create_res.json()["id"]
        res = client.delete(f"/api/characters/{char_id}")
        assert res.status_code == 204
        assert client.get(f"/api/characters/{char_id}").status_code == 404

    def test_create_character_missing_name(self, client):
        res = client.post("/api/characters/", json={"persona": "test"})
        assert res.status_code == 422

    def test_create_character_missing_persona(self, client):
        res = client.post("/api/characters/", json={"name": "Test"})
        assert res.status_code == 422

    def test_create_character_with_data_url_avatar(self, client):
        # Uploaded images are stored as base64 data URLs, well over the old 500-char limit.
        big_avatar = "data:image/png;base64," + ("A" * 2000)
        res = client.post("/api/characters/", json={**SAMPLE_CHARACTER, "avatar_url": big_avatar})
        assert res.status_code == 201
        assert res.json()["avatar_url"] == big_avatar


class TestConversations:
    def _create_character(self, client):
        res = client.post("/api/characters/", json=SAMPLE_CHARACTER)
        return res.json()["id"]

    def test_create_conversation(self, client):
        char_id = self._create_character(client)
        res = client.post(f"/api/characters/{char_id}/conversations")
        assert res.status_code == 201
        data = res.json()
        assert data["character_id"] == char_id
        # Should have greeting message
        assert len(data["messages"]) == 1
        assert data["messages"][0]["role"] == "assistant"

    def test_create_conversation_no_greeting(self, client):
        char_data = {**SAMPLE_CHARACTER, "greeting": None}
        res = client.post("/api/characters/", json=char_data)
        char_id = res.json()["id"]
        res = client.post(f"/api/characters/{char_id}/conversations")
        assert res.status_code == 201
        assert len(res.json()["messages"]) == 0

    def test_list_conversations(self, client):
        char_id = self._create_character(client)
        client.post(f"/api/characters/{char_id}/conversations")
        client.post(f"/api/characters/{char_id}/conversations")
        res = client.get(f"/api/characters/{char_id}/conversations")
        assert res.status_code == 200
        assert len(res.json()) == 2

    def test_get_conversation(self, client):
        char_id = self._create_character(client)
        create_res = client.post(f"/api/characters/{char_id}/conversations")
        conv_id = create_res.json()["id"]
        res = client.get(f"/api/conversations/{conv_id}")
        assert res.status_code == 200
        assert res.json()["id"] == conv_id

    def test_delete_conversation(self, client):
        char_id = self._create_character(client)
        create_res = client.post(f"/api/characters/{char_id}/conversations")
        conv_id = create_res.json()["id"]
        res = client.delete(f"/api/conversations/{conv_id}")
        assert res.status_code == 204


class TestHealthCheck:
    def test_health(self, client):
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json() == {"status": "ok"}


class TestCharacterGenerate:
    def test_generate_character(self, client, monkeypatch):
        async def fake_generate(idea):
            return {
                "name": "Captain Nova",
                "tagline": "Fearless space explorer",
                "description": "A daring starship captain.",
                "persona": "You are Captain Nova, a fearless explorer of deep space.",
                "greeting": "Ready for adventure, cadet?",
            }

        monkeypatch.setattr("routers.characters.generate_character", fake_generate)
        res = client.post("/api/characters/generate", json={"idea": "a space captain"})
        assert res.status_code == 200
        data = res.json()
        assert data["name"] == "Captain Nova"
        assert data["persona"].startswith("You are Captain Nova")

    def test_generate_character_requires_idea(self, client):
        res = client.post("/api/characters/generate", json={})
        assert res.status_code == 422

    def test_generate_character_llm_error(self, client, monkeypatch):
        async def fake_generate(idea):
            raise RuntimeError("connection refused")

        monkeypatch.setattr("routers.characters.generate_character", fake_generate)
        res = client.post("/api/characters/generate", json={"idea": "x"})
        assert res.status_code == 502


class TestClearDatabase:
    def test_clear_database(self, client):
        char = client.post("/api/characters/", json=SAMPLE_CHARACTER).json()
        client.post(f"/api/characters/{char['id']}/conversations")
        res = client.delete("/api/settings/database")
        assert res.status_code == 204
        assert client.get("/api/characters/").json() == []
