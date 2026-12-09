from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.core.database import get_db
from app.models.user import User
from app.models.meeting import Meeting
from app.models.translation import Translation
from app.api.v1.deps import get_admin_user

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/users")
async def list_users(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    result = await db.execute(select(User).order_by(User.created_at.desc()).limit(100))
    users = result.scalars().all()
    return [
        {
            "id": str(u.id),
            "email": u.email,
            "full_name": u.full_name,
            "is_active": u.is_active,
            "is_admin": u.is_admin,
            "preferred_language": u.preferred_language,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
    ]


@router.patch("/users/{user_id}/ban")
async def ban_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user:
        user.is_active = False
    return {"status": "banned"}


@router.get("/analytics")
async def get_analytics(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    total_users = (await db.execute(select(func.count(User.id)))).scalar()
    total_meetings = (await db.execute(select(func.count(Meeting.id)))).scalar()
    total_translations = (await db.execute(select(func.count(Translation.id)))).scalar()

    lang_result = await db.execute(
        select(Translation.target_language, func.count(Translation.id))
        .group_by(Translation.target_language)
        .order_by(func.count(Translation.id).desc())
        .limit(10)
    )
    language_usage = [{"language": row[0], "count": row[1]} for row in lang_result]

    avg_latency = (
        await db.execute(select(func.avg(Translation.latency_ms)))
    ).scalar()

    return {
        "total_users": total_users,
        "total_meetings": total_meetings,
        "total_translations": total_translations,
        "language_usage": language_usage,
        "avg_translation_latency_ms": round(avg_latency or 0, 2),
    }
