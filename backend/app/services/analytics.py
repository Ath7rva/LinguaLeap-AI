from collections import defaultdict
from datetime import datetime, timedelta
from statistics import mean

from app.models import Interaction, User


def mean_or_zero(values):
    return round(mean(values), 1) if values else 0


# Only activities with a right or wrong answer count towards scores. Reading a lesson,
# asking the tutor a question or using the translator proves nothing about ability.
SCORED_TYPES = {"exercise", "generated-exercise", "listening", "pronunciation", "review", "tutor"}


def scored(interactions):
    return [item for item in interactions if item.interaction_type in SCORED_TYPES]


def interaction_metrics(interactions):
    total = len(interactions)
    correct = sum(1 for item in interactions if item.correct)
    return {
        "n": total,
        "mean_score": mean_or_zero([item.score for item in interactions]),
        "accuracy": round(correct / total * 100, 1) if total else 0,
        "mean_engagement_seconds": mean_or_zero([item.engagement_seconds for item in interactions]),
        "mean_learning_gain": mean_or_zero([
            item.post_test_score - item.pre_test_score
            for item in interactions
            if item.pre_test_score is not None and item.post_test_score is not None
        ]),
    }


def grouped_metrics(interactions, field, allowed_values):
    return {
        value: interaction_metrics([item for item in interactions if getattr(item, field) == value])
        for value in allowed_values
    }


def daily_activity(interactions, days: int = 7):
    """Real activity per UTC day, oldest first, including the empty days."""
    today = datetime.utcnow().date()
    rows = []
    for offset in range(days - 1, -1, -1):
        day = today - timedelta(days=offset)
        items = [item for item in interactions if item.created_at and item.created_at.date() == day]
        graded = scored(items)
        rows.append({
            "date": day.isoformat(),
            "activities": len(items),
            "average_score": round(mean(item.score for item in graded)) if graded else None,
        })
    return rows


def skill_metrics(interactions):
    grouped = defaultdict(list)
    for item in interactions:
        grouped["vocabulary" if item.skill == "vocabulary-recall" else item.skill].append(item.score)
    return [{"skill": skill, "score": round(mean(scores)), "n": len(scores)} for skill, scores in grouped.items()]


def research_summary(users: list[User], interactions: list[Interaction]):
    consented = [user for user in users if user.research_consent]
    observed = [item for item in interactions if not item.is_simulated]
    simulated = [item for item in interactions if item.is_simulated]
    return {
        "total_users": len(users),
        "consented_participants": len(consented),
        "observed_interactions": len(observed),
        "simulated_interactions": len(simulated),
        "average_xp": round(mean([user.xp for user in users])) if users else 0,
    }
