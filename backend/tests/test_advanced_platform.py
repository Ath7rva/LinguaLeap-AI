import json
from types import SimpleNamespace

import pytest

from app.services import ai
from app.services.placement import PLACEMENT
from app.services.pronunciation import compare_words
from tests.conftest import register


def auth_headers(data):
    return {"Authorization": f"Bearer {data['access_token']}"}


def researcher(client, email="advanced@admin.local"):
    return register(client, email, consent=False, researcher_access_code="test-researcher-code")


def test_refresh_token_rotates_and_rejects_reuse(client):
    data = register(client, "refresh@example.com", consent=False)
    rotated = client.post("/auth/refresh", json={"refresh_token": data["refresh_token"]})
    assert rotated.status_code == 200
    assert rotated.json()["refresh_token"] != data["refresh_token"]
    assert client.post("/auth/refresh", json={"refresh_token": data["refresh_token"]}).status_code == 401


def test_email_verification_and_password_reset(client):
    data = register(client, "security@example.com", consent=False)
    assert client.post("/auth/verify-email", json={"token": data["verification_token"]}).json()["verified"] is True
    forgot = client.post("/auth/forgot-password", json={"email": "security@example.com"}).json()
    assert client.post("/auth/reset-password", json={
        "token": forgot["reset_token"],
        "password": "NewSecurePass123!",
    }).status_code == 200
    assert client.post("/auth/login", data={
        "username": "security@example.com",
        "password": "NewSecurePass123!",
    }).status_code == 200


def test_registration_preserves_selected_language(client):
    response = client.post("/auth/register", json={
        "name": "German Learner",
        "email": "selected-language@example.com",
        "password": "SecurePass123!",
        "selected_language": "de",
    })
    assert response.status_code == 201
    assert response.json()["user"]["selected_language"] == "de"


def placement_answers(language, wrong=()):
    return {item["id"]: "wrong" if item["id"] in wrong else item["answer"] for item in PLACEMENT[language]}


def test_placement_sets_cefr_and_mastery(client):
    data = register(client, "placement@example.com", consent=False)
    response = client.post("/advanced/placement", headers=auth_headers(data), json={"answers": placement_answers("hi")})
    assert response.status_code == 200
    assert response.json()["cefr_level"] == "B1"
    path = client.get("/advanced/learning-path", headers=auth_headers(data)).json()
    assert any(item["attempts"] for item in path["mastery"])
    assert path["recommendation"]["reason"]


def test_placement_requires_lower_levels_first(client):
    data = register(client, "placement2@example.com", consent=False)
    result = client.post("/advanced/placement", headers=auth_headers(data), json={
        "answers": placement_answers("hi", wrong=("hi-p3",)),
    }).json()
    assert result["cefr_level"] == "A1"
    assert result["score"] == 83


def test_every_placement_answer_is_one_of_its_options():
    for items in PLACEMENT.values():
        for item in items:
            assert item["options"].count(item["answer"]) == 1


def test_questions_never_leak_their_answers(client):
    headers = auth_headers(register(client, "leak@example.com", consent=False))
    listings = [
        client.get("/platform/exercises", headers=headers).json()["exercises"],
        client.get("/advanced/listening", headers=headers).json()["exercises"],
        client.get("/advanced/placement", headers=headers).json()["questions"],
    ]
    assert all(items and all("answer" not in item for item in items) for items in listings)


def test_listening_attempt_updates_mastery(client):
    data = register(client, "listen@example.com", consent=False)
    response = client.post("/advanced/listening", headers=auth_headers(data), json={
        "exercise_id": "hi-listen-a1",
        "answer": "How are you?",
        "playback_count": 1,
        "transcript_revealed": False,
    })
    assert response.status_code == 200
    assert response.json()["correct"] is True
    assert response.json()["score"] == 100


def test_pronunciation_feedback_labels_word_differences():
    result = compare_words("Guten Morgen mein Freund", "Guten Abend Freund extra")
    statuses = {item["status"] for item in result["words"]}
    assert "matched" in statuses
    assert "substituted" in statuses or "missed" in statuses
    assert "phoneme-level" in result["disclaimer"]


def test_async_pronunciation_job_returns_word_feedback(client, monkeypatch):
    monkeypatch.setattr(ai, "transcribe_audio", lambda *_args, **_kwargs: "Guten Morgen")
    data = register(client, "pronunciation-job@example.com", consent=False)
    response = client.post(
        "/advanced/pronunciation-jobs",
        headers=auth_headers(data),
        files={"audio": ("speech.webm", b"sample-audio", "audio/webm")},
        data={
            "target": "Guten Morgen",
            "language_code": "de",
            "engagement_seconds": "12",
            "idempotency_key": "pronunciation-test-key",
        },
    )
    assert response.status_code == 202
    job = client.get(f"/advanced/jobs/{response.json()['job_id']}", headers=auth_headers(data)).json()
    assert job["status"] == "completed"
    assert job["result"]["score"] == 100
    assert job["result"]["word_feedback"]


def fake_completion(content):
    message = SimpleNamespace(message=SimpleNamespace(content=json.dumps(content)))
    return SimpleNamespace(choices=[message], usage=SimpleNamespace(prompt_tokens=10, completion_tokens=5))


def test_tutor_failure_returns_503_and_changes_nothing(client, monkeypatch):
    monkeypatch.setattr(ai.settings, "groq_api_key", "")
    headers = auth_headers(register(client, "tutor-down@example.com", consent=False))
    response = client.post("/platform/tutor", headers=headers, json={"message": "Hallo", "language_code": "de"})
    assert response.status_code == 503
    bootstrap = client.get("/platform/bootstrap", headers=headers).json()
    assert bootstrap["user"]["xp"] == 0
    assert bootstrap["dashboard"]["metrics"]["total_interactions"] == 0


def test_tutor_moves_to_next_model_when_one_is_retired(client, monkeypatch):
    monkeypatch.setattr(ai.settings, "groq_api_key", "configured")
    used = []

    def create(**kwargs):
        used.append(kwargs["model"])
        if len(used) == 1:
            raise RuntimeError("model_decommissioned")
        return fake_completion({"reply": "Sehr gut!", "attempt_score": 90, "vocab_term": "gut", "vocab_meaning": "good"})

    monkeypatch.setattr(ai.client.chat.completions, "create", create)
    headers = auth_headers(register(client, "retired@example.com", consent=False))
    response = client.post("/platform/tutor", headers=headers, json={"message": "Mir geht es gut", "language_code": "de"})
    assert response.status_code == 200
    assert used == ai.CHAT_MODELS[:2]
    assert response.json()["xp_awarded"] == 10


def test_asking_a_question_in_english_is_not_scored(client, monkeypatch):
    monkeypatch.setattr(ai.settings, "groq_api_key", "configured")
    monkeypatch.setattr(ai.client.chat.completions, "create", lambda **_k: fake_completion({"reply": "Say Hallo.", "attempt_score": None}))
    headers = auth_headers(register(client, "english@example.com", consent=False))
    body = client.post("/platform/tutor", headers=headers, json={"message": "How do I say hi?", "language_code": "de"}).json()
    assert body["score"] is None and body["xp_awarded"] == 0
    metrics = client.get("/platform/analytics", headers=headers).json()["metrics"]
    assert metrics["total_interactions"] == 1 and metrics["scored_activities"] == 0


def test_generated_practice_rejects_an_answer_outside_the_options(monkeypatch):
    monkeypatch.setattr(ai.settings, "groq_api_key", "configured")
    bad = {"prompt": "Pick one", "options": ["a", "b", "c"], "answer": "z", "explanation": "x", "skill": "grammar"}
    monkeypatch.setattr(ai.client.chat.completions, "create", lambda **_k: fake_completion({"exercises": [bad, bad]}))
    with pytest.raises(ai.AIUnavailable):
        ai.generate_personalized_practice("de", "A1", ["grammar"], [])


def test_guest_gets_isolated_workspace_and_cannot_use_password_login(client):
    first = client.post("/auth/guest", json={"language_code": "ja"})
    second = client.post("/auth/guest", json={"language_code": "ja"})
    assert first.status_code == second.status_code == 201
    guest = first.json()["user"]
    assert guest["is_guest"] is True and guest["id"] != second.json()["user"]["id"]
    headers = auth_headers(first.json())
    dashboard = client.get("/platform/bootstrap", headers=headers).json()["dashboard"]
    assert (guest["xp"], guest["streak"], guest["cefr_level"]) == (0, 0, "A1")
    assert dashboard["metrics"]["total_interactions"] == dashboard["metrics"]["completed_lessons"] == 0
    client.post("/platform/exercises/submit", headers=headers, json={"exercise_id": "ja-mcq-hello", "answer": "こんにちは"})
    assert client.get("/auth/me", headers=headers).json()["streak"] == 1
    assert client.post("/auth/login", data={"username": guest["email"], "password": "!"}).status_code == 401
    assert client.delete("/platform/account", headers=headers).status_code == 204


def test_romanized_answers_are_accepted(client, learner):
    _, headers = learner
    body = client.post("/platform/exercises/submit", headers=headers, json={"exercise_id": "hi-fill-thanks", "answer": " Dhanyavaad "}).json()
    assert body["correct"] is True


def test_japanese_pronunciation_is_scored_by_character():
    assert 50 < compare_words("駅はどこですか。", "駅はどこ").get("score") < 100


def test_account_deletion_removes_advanced_records(client):
    data = register(client, "delete-advanced@example.com", consent=True)
    headers = auth_headers(data)
    assert client.post("/advanced/listening", headers=headers, json={
        "exercise_id": "hi-listen-a1",
        "answer": "How are you?",
        "playback_count": 1,
        "transcript_revealed": False,
    }).status_code == 200
    response = client.delete("/platform/account", headers=headers)
    assert response.status_code == 204
    assert client.get("/auth/me", headers=headers).status_code == 401


def test_researcher_invitation_allows_researcher_registration(client):
    owner = researcher(client, "owner@admin.local")
    invitation = client.post("/advanced/researcher-invitations", headers=auth_headers(owner), json={
        "email": "invited@example.edu",
    }).json()
    invited = client.post("/auth/register", json={
        "name": "Invited Researcher",
        "email": "invited@example.edu",
        "password": "SecurePass123!",
        "invitation_token": invitation["invitation_token"],
    })
    assert invited.status_code == 201
    assert invited.json()["user"]["role"] == "researcher"
    assert invited.json()["user"]["email_verified"] is True


def test_experiment_configuration_freezes_and_assignment_is_stable(client):
    owner = researcher(client, "experiment-owner@admin.local")
    headers = auth_headers(owner)
    created = client.post("/advanced/experiments", headers=headers, json={
        "name": "Tutor modality trial",
        "hypothesis": "Multimodal practice improves observed task scores.",
    }).json()
    activated = client.post(f"/advanced/experiments/{created['id']}/activate", headers=headers)
    assert activated.json()["status"] == "active"

    participant = register(client, "experiment-participant@example.com", consent=True)
    participant_headers = auth_headers(participant)
    first = client.post(f"/advanced/experiments/{created['id']}/enroll", headers=participant_headers).json()
    second = client.post(f"/advanced/experiments/{created['id']}/enroll", headers=participant_headers).json()
    assert first == second
    assert second["assignment_locked"] is True


def test_research_quality_marks_small_samples(client):
    owner = researcher(client, "quality@admin.local")
    response = client.get("/advanced/research-quality", headers=auth_headers(owner))
    assert response.status_code == 200
    assert response.json()["warnings"]
    assert "completion_funnel" in response.json()


def test_markdown_marks_are_removed_from_tutor_replies():
    assert ai.TutorPayload(reply="Say **Hallo** or `Tag`.").reply == "Say Hallo or Tag."


def test_api_docs_are_not_blocked_by_the_security_policy(client):
    assert "content-security-policy" not in client.get("/docs").headers
    assert "content-security-policy" in client.get("/health").headers


def test_exercises_that_reveal_their_answer_are_dropped():
    def item(prompt, answer):
        return {"prompt": prompt, "options": [answer, "x1", "x2", "x3"], "answer": answer, "explanation": "Because.", "skill": "vocabulary"}

    good = [item("How do you say hello?", "नमस्ते"), item("Choose the article for Tisch.", "der")]
    leaking = [item("Translate hello (नमस्ते).", "नमस्ते"), item("Is it der or die?", "der")]
    payload = ai.GeneratedPracticePayload(exercises=leaking + good)
    assert [entry.prompt for entry in payload.exercises] == [entry["prompt"] for entry in good]


def test_personalised_practice_only_reuses_words_from_the_selected_language(client, monkeypatch):
    seen = {}

    def fake_practice(language, _level, _weak, terms):
        seen[language] = terms
        raise ai.AIUnavailable("stop here")

    token = client.post("/auth/guest", json={"language_code": "hi"}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    monkeypatch.setattr(ai, "generate_personalized_practice", fake_practice)
    client.post("/platform/exercises/submit", headers=headers, json={"exercise_id": "hi-fill-thanks", "answer": "wrong"})
    client.post("/advanced/practice-jobs", headers=headers, json={"idempotency_key": "language-hi"})
    client.post("/platform/language", headers=headers, json={"language_code": "ja"})
    client.post("/advanced/practice-jobs", headers=headers, json={"idempotency_key": "language-ja"})
    assert seen["hi"] and seen["ja"] == []
