# Load libraries
import hashlib
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from backend.config import get_config, get_jwt_signing_key
from backend.models.refresh_token import RefreshToken

ALGORITHM = "HS256"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=12)


# Hashes a password using bcrypt
def hash_password(password: str) -> str:
    return pwd_context.hash(password)


# Verifies a password against its hash
def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


# Creates a short-lived JWT access token
def create_access_token(user_id: int, role: str) -> str:
    config = get_config()
    expire_minutes = config.get("jwt", {}).get("access_token_expire_minutes", 15)
    expire = datetime.now(timezone.utc) + timedelta(minutes=expire_minutes)
    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": expire,
        "type": "access",
    }

    return jwt.encode(payload, get_jwt_signing_key(), algorithm=ALGORITHM)


# Creates a long-lived JWT refresh token and stores its hash
def create_refresh_token(user_id: int, db: Session) -> str:
    config = get_config()
    expire_days = config.get("jwt", {}).get("refresh_token_expire_days", 7)
    expire = datetime.now(timezone.utc) + timedelta(days=expire_days)
    payload = {
        "sub": str(user_id),
        "exp": expire,
        "type": "refresh",
    }
    token = jwt.encode(payload, get_jwt_signing_key(), algorithm=ALGORITHM)

    token_hash = hashlib.sha256(token.encode()).hexdigest()
    db_token = RefreshToken(
        token_hash=token_hash,
        user_id=user_id,
        expires_at=expire,
    )
    db.add(db_token)
    db.commit()

    return token


# Decodes and validates a JWT token
def decode_token(token: str) -> dict:
    return jwt.decode(token, get_jwt_signing_key(), algorithms=[ALGORITHM])


# Revokes a refresh token by marking it in the database
def revoke_refresh_token(token: str, db: Session) -> None:
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    db_token = db.query(RefreshToken).filter(RefreshToken.token_hash == token_hash).first()

    if db_token:
        db_token.is_revoked = True
        db.commit()


# Checks if a refresh token is valid and not revoked or expired
def is_refresh_token_valid(token: str, db: Session) -> bool:
    token_hash = hashlib.sha256(token.encode()).hexdigest()
    db_token = db.query(RefreshToken).filter(
        RefreshToken.token_hash == token_hash,
        RefreshToken.is_revoked == False,
    ).first()

    if not db_token:
        return False

    if db_token.expires_at.replace(tzinfo=timezone.utc) < datetime.now(timezone.utc):
        return False

    return True

