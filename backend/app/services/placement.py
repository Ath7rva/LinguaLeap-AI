"""A short, real placement check. Two questions per level, graded on the server."""

PLACEMENT = {
    "hi": [
        {"id": "hi-p1", "level": "A1", "skill": "vocabulary", "prompt": "What does धन्यवाद (dhanyavaad) mean?", "options": ["Thank you", "Goodbye", "Please", "Sorry"], "answer": "Thank you"},
        {"id": "hi-p2", "level": "A1", "skill": "vocabulary", "prompt": "Which word means “water”?", "options": ["किताब (kitaab)", "पानी (paani)", "रोटी (roti)", "घर (ghar)"], "answer": "पानी (paani)"},
        {"id": "hi-p3", "level": "A2", "skill": "grammar", "prompt": "Complete: मैं ठीक ___। (I am fine.)", "options": ["है (hai)", "हो (ho)", "हूँ (hoon)", "हैं (hain)"], "answer": "हूँ (hoon)"},
        {"id": "hi-p4", "level": "A2", "skill": "grammar", "prompt": "Which one correctly says “my book”?", "options": ["मेरा किताब (mera kitaab)", "मेरी किताब (meri kitaab)", "मेरे किताब (mere kitaab)", "मुझे किताब (mujhe kitaab)"], "answer": "मेरी किताब (meri kitaab)"},
        {"id": "hi-p5", "level": "B1", "skill": "grammar", "prompt": "“I ate an apple.” Which is correct?", "options": ["मैं सेब खाया", "मैंने सेब खाया", "मुझे सेब खाया", "मेरा सेब खाया"], "answer": "मैंने सेब खाया"},
        {"id": "hi-p6", "level": "B1", "skill": "translation", "prompt": "What does अगर बारिश हुई तो हम घर पर रहेंगे mean?", "options": ["If it rains, we will stay home", "It rained, so we stayed home", "We stay home when it is hot", "We went home before the rain"], "answer": "If it rains, we will stay home"},
    ],
    "de": [
        {"id": "de-p1", "level": "A1", "skill": "vocabulary", "prompt": "What does “Danke” mean?", "options": ["Thank you", "Please", "Hello", "Sorry"], "answer": "Thank you"},
        {"id": "de-p2", "level": "A1", "skill": "grammar", "prompt": "Complete: Ich ___ Anna.", "options": ["heißt", "heiße", "heißen", "heiß"], "answer": "heiße"},
        {"id": "de-p3", "level": "A2", "skill": "grammar", "prompt": "Which sentence has the correct word order?", "options": ["Morgens ich trinke Kaffee.", "Morgens trinke ich Kaffee.", "Ich morgens trinke Kaffee.", "Trinke ich Kaffee morgens."], "answer": "Morgens trinke ich Kaffee."},
        {"id": "de-p4", "level": "A2", "skill": "grammar", "prompt": "Complete: Ich möchte ___ Kaffee.", "options": ["ein", "eine", "einen", "einem"], "answer": "einen"},
        {"id": "de-p5", "level": "B1", "skill": "grammar", "prompt": "Complete: Ich bleibe zu Hause, weil ich krank ___.", "options": ["bin", "ist", "sein", "war gewesen"], "answer": "bin"},
        {"id": "de-p6", "level": "B1", "skill": "translation", "prompt": "What does “Wenn ich Zeit hätte, würde ich mitkommen” mean?", "options": ["If I had time, I would come along", "When I have time, I come along", "I had time, so I came along", "I will come when it is time"], "answer": "If I had time, I would come along"},
    ],
    "ja": [
        {"id": "ja-p1", "level": "A1", "skill": "vocabulary", "prompt": "What does ありがとう (arigatou) mean?", "options": ["Thank you", "Good morning", "Excuse me", "Goodbye"], "answer": "Thank you"},
        {"id": "ja-p2", "level": "A1", "skill": "vocabulary", "prompt": "Which word means “water”?", "options": ["本 (hon)", "水 (mizu)", "駅 (eki)", "人 (hito)"], "answer": "水 (mizu)"},
        {"id": "ja-p3", "level": "A2", "skill": "grammar", "prompt": "Complete: 水___飲みます。 (I drink water.)", "options": ["を (o)", "に (ni)", "で (de)", "へ (e)"], "answer": "を (o)"},
        {"id": "ja-p4", "level": "A2", "skill": "grammar", "prompt": "What is the polite past form of 行きます (ikimasu)?", "options": ["行きません", "行きました", "行きましょう", "行って"], "answer": "行きました"},
        {"id": "ja-p5", "level": "B1", "skill": "grammar", "prompt": "“You may take photos.” Which is correct?", "options": ["写真を撮ってもいいです。", "写真を撮ってはいけません。", "写真を撮りたいです。", "写真を撮ったことがあります。"], "answer": "写真を撮ってもいいです。"},
        {"id": "ja-p6", "level": "B1", "skill": "translation", "prompt": "What does 雨が降ったら、行きません mean?", "options": ["If it rains, I will not go", "It rained, so I did not go", "I go even when it rains", "I will not go because it is late"], "answer": "If it rains, I will not go"},
    ],
}


def public_questions(language_code: str):
    return [{key: value for key, value in item.items() if key != "answer"} for item in PLACEMENT[language_code]]


def grade(language_code: str, answers: dict[str, str]):
    """Score each question. A level counts only when every level below it was passed too."""
    results = [{**item, "correct": answers.get(item["id"]) == item["answer"]} for item in PLACEMENT[language_code]]
    score = round(sum(item["correct"] for item in results) / len(results) * 100)
    passed = {level: sum(r["correct"] for r in results if r["level"] == level) for level in ("A1", "A2", "B1")}
    level = "A1"
    if passed["A1"] >= 1 and passed["A2"] == 2:
        level = "B1" if passed["B1"] == 2 else "A2"
    return score, level, results
