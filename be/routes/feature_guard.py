"""Server-side check that a feature flag is on for the signed-in listener."""
from fastapi import Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.user import User
from routes.user_auth import get_current_user
from services import feature_flags


def require_feature(key: str, label: str):
    """Dependency: 403 when the flag is off for this listener. Admin routes never use it."""
    async def check(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)) -> None:
        if not await feature_flags.is_enabled(db, key, user.id):
            raise HTTPException(status_code=403, detail=f"{label} are switched off right now")

    return check
