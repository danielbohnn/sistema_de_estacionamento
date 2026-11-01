from fastapi import APIRouter
from pydantic import BaseModel

from controllers import auth_controller
from controllers.auth_controller import BearerCredentials

router = APIRouter(tags=["RF01 - Autenticar Usuário"])


class LoginRequest(BaseModel):
    username: str
    password: str


@router.post("/login")
def post_login(request: LoginRequest):
    return auth_controller.login(request.username, request.password)


@router.post("/logout", status_code=204)
def post_logout(credentials: BearerCredentials):
    auth_controller.logout(credentials)
