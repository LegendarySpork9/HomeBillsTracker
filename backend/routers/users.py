# Load libraries
import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.middleware.rbac import require_admin
from backend.models.user import User
from backend.schemas.user import UserCreate, UserResponse, UserUpdate
from backend.services.auth_service import hash_password

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/users", tags=["users"])


# Lists all users
@router.get("", response_model=list[UserResponse])
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    return db.query(User).all()


# Creates a new user
@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(
    request: UserCreate,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin),
):
    if db.query(User).filter(User.username == request.username).first():
        logger.warning("Attempt to create user with duplicate username '%s'.", request.username)
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Username already exists")

    if request.role not in ("admin", "resident"):
        logger.warning("Attempt to create user with invalid role '%s'.", request.role)
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Role must be admin or resident")

    user = User(
        username=request.username,
        password_hash=hash_password(request.password),
        role=request.role,
        property_id=admin.property_id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    logger.info("User '%s' created with role '%s' (ID %s).", user.username, user.role, user.id)
    return user


# Gets a user by ID
@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        logger.warning("User ID %s not found.", user_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    return user


# Updates a user's role, status, or password
@router.patch("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    request: UserUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        logger.warning("Update attempt for missing user ID %s.", user_id)
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    if request.role is not None:
        if request.role not in ("admin", "resident"):
            logger.warning("Update attempt with invalid role '%s' for user ID %s.", request.role, user_id)
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Role must be admin or resident")

        user.role = request.role

    if request.is_active is not None:
        user.is_active = request.is_active

    if request.password is not None:
        user.password_hash = hash_password(request.password)

    changes = []

    if request.role is not None:
        changes.append(f"role={request.role}")

    if request.is_active is not None:
        changes.append(f"is_active={request.is_active}")
        
    if request.password is not None:
        changes.append("password changed")

    db.commit()
    db.refresh(user)

    logger.info("User '%s' (ID %s) updated: %s.", user.username, user_id, ", ".join(changes))
    return user

