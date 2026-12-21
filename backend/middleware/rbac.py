# Load libraries
import logging

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models.user import User
from backend.services.auth_service import decode_token

logger = logging.getLogger(__name__)

security = HTTPBearer(auto_error=False)


# Extracts and validates the current user from the JWT token
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    token = credentials.credentials

    try:
        payload = decode_token(token)

    except JWTError:
        logger.warning("Request with invalid or expired JWT.", exc_info=True)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

    if payload.get("type") != "access":
        logger.warning("Request with non-access token type.")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token type")

    user_id = int(payload["sub"])
    user = db.query(User).filter(User.id == user_id).first()

    if not user or not user.is_active:
        logger.warning("Request for missing or inactive user ID %s.", user_id)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found or inactive")

    return user


# Creates a dependency that requires a specific role
def require_role(role: str):
    def _dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role != role:
            logger.warning("User '%s' denied access, requires '%s' role.", current_user.username, role)
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")

        return current_user

    return _dependency


require_admin = require_role("admin")
