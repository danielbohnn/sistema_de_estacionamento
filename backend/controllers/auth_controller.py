from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from models.user import User, UserRole
from services import auth_service

bearer_scheme = HTTPBearer(auto_error=False)
BearerCredentials = Annotated[
    HTTPAuthorizationCredentials | None, Depends(bearer_scheme)
]


def login(username: str, password: str) -> dict:
    try:
        token, user = auth_service.login(username, password)

    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc

    return {
        "access_token": token,
        "token_type": "bearer",
        "username": user.username,
        "name": user.name,
        "role": user.role.value,
    }


def logout(credentials: BearerCredentials) -> None:
    if credentials is not None:
        auth_service.logout(credentials.credentials)


def get_current_user(credentials: BearerCredentials) -> User:
    """Resolve the logged user from the ``Authorization: Bearer`` header."""
    user = None

    if credentials is not None:
        user = auth_service.get_user_by_token(credentials.credentials)

    if user is None:
        raise HTTPException(status_code=401, detail="Not authenticated.")

    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_admin(current_user: CurrentUser) -> User:
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin role required.")

    return current_user


AdminUser = Annotated[User, Depends(require_admin)]
