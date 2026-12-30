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


def create_guest(db: Session, language_code: str) -> User:
    """Create an isolated, empty demo account."""
    user = User(
        anonymous_id=f"LL-{uuid4().hex[:12].upper()}",
        name="Guest",
        email=f"{uuid4().hex}{GUEST_DOMAIN}",
        password_hash="!",  # not a valid hash, so a guest can never sign in with a password
        role="learner",
        email_verified=True,
        selected_language=language_code,
    )
    db.add(user)
    db.flush()
    db.add(MemoryProfile(user_id=user.id))
    return user
