"""Guest workspaces for the public demo, and complete account removal."""
from datetime import datetime, timedelta
from uuid import uuid4

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import (
    AIJob, AuditLog, Experiment, ExperimentEnrollment, GeneratedExercise, Interaction, LessonProgress,
    ListeningAttempt, MemoryProfile, OneTimeToken, ProviderUsage, RefreshSession, ResearcherInvitation,
    ReviewItem, SkillMastery, User,
)
from app.services.content import CURRICULUM

GUEST_DOMAIN = "@guest.local"
settings = get_settings()


def is_guest(user: User) -> bool:
    return user.email.endswith(GUEST_DOMAIN)


def remove_users(db: Session, user_ids: list[int]):
    """Delete users and every record that points at them. The caller commits."""
    if not user_ids:
        return
    created = [row[0] for row in db.query(Experiment.id).filter(Experiment.created_by_user_id.in_(user_ids))]
    if created:
        db.query(ExperimentEnrollment).filter(ExperimentEnrollment.experiment_id.in_(created)).delete(synchronize_session=False)
        db.query(Experiment).filter(Experiment.id.in_(created)).delete(synchronize_session=False)
    db.query(ResearcherInvitation).filter(ResearcherInvitation.invited_by_user_id.in_(user_ids)).delete(synchronize_session=False)
    for model in (
        ExperimentEnrollment, GeneratedExercise, AIJob, ListeningAttempt, RefreshSession, OneTimeToken,
        ProviderUsage, AuditLog, SkillMastery, Interaction, LessonProgress, ReviewItem, MemoryProfile,
    ):
        db.query(model).filter(model.user_id.in_(user_ids)).delete(synchronize_session=False)
    db.query(User).filter(User.id.in_(user_ids)).delete(synchronize_session=False)


def remove_expired_guests(db: Session, batch: int = 25):
    cutoff = datetime.utcnow() - timedelta(hours=settings.guest_lifetime_hours)
    expired = [row[0] for row in db.query(User.id).filter(
        User.email.like(f"%{GUEST_DOMAIN}"), User.created_at < cutoff,
    ).limit(batch)]
    remove_users(db, expired)


# One week of sample activity: (days ago, type, skill, score, prompt)
SAMPLE_WEEK = [
    (6, "exercise", "vocabulary", 100, "How do you say 'Hello'?"),
    (6, "exercise", "writing", 25, "Type the word for 'Thank you'."),
    (5, "listening", "listening", 80, "What is the speaker asking?"),
    (4, "exercise", "writing", 100, "Type the word for 'Thank you'."),
    (3, "pronunciation", "speaking", 67, "Greeting"),
    (3, "review", "vocabulary-recall", 80, "Greeting"),
    (2, "exercise", "grammar", 25, "Complete the sentence."),
    (1, "exercise", "grammar", 100, "Complete the sentence."),
    (1, "review", "vocabulary-recall", 100, "Thank you"),
]


def create_guest(db: Session, language_code: str) -> User:
    """A private throwaway account with a week of sample history, flagged is_simulated."""
    now = datetime.utcnow()
    first_level = CURRICULUM[language_code][0]["lessons"]
    user = User(
        anonymous_id=f"LL-{uuid4().hex[:12].upper()}",
        name="Guest",
        email=f"{uuid4().hex}{GUEST_DOMAIN}",
        password_hash="!",  # not a valid hash, so a guest can never sign in with a password
        role="learner",
        email_verified=True,
        proficiency="beginner",
        cefr_level="A2",
        selected_language=language_code,
        xp=155,
        streak=6,
        last_active=now - timedelta(days=1),
        created_at=now,
    )
    db.add(user)
    db.flush()
    db.add(MemoryProfile(user_id=user.id))
    for lesson in first_level:
        db.add(LessonProgress(
            user_id=user.id, lesson_id=lesson["id"], language_code=language_code,
            completed=True, score=100, completed_at=now - timedelta(days=2),
        ))
        for term in lesson["review_terms"]:
            db.add(ReviewItem(
                user_id=user.id, language_code=language_code, term=term["term"], translation=term["translation"],
                next_review_at=now - timedelta(hours=1), repetition=1, interval_days=1,
            ))
    totals: dict[str, list[float]] = {}
    for days, kind, skill, score, prompt in SAMPLE_WEEK:
        db.add(Interaction(
            user_id=user.id, language_code=language_code, interaction_type=kind, skill=skill, prompt=prompt,
            response="Sample activity", correct=score >= 70, score=score, xp_earned=10, engagement_seconds=40,
            is_simulated=True, created_at=now - timedelta(days=days),
        ))
        totals.setdefault(skill.split("-")[0], []).append(score)
    for skill, scores in totals.items():
        db.add(SkillMastery(
            user_id=user.id, language_code=language_code, skill=skill, attempts=len(scores),
            correct_attempts=sum(score >= 70 for score in scores), mastery=round(sum(scores) / len(scores), 1),
            last_practiced_at=now - timedelta(days=1),
        ))
    return user
