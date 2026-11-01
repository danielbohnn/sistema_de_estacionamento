from fastapi import APIRouter
from pydantic import BaseModel

from controllers import auth_controller
from controllers.auth_controller import CredenciaisBearer

router = APIRouter(tags=["RF01 - Autenticar Usuário"])


class RequisicaoLogin(BaseModel):
    usuario: str
    senha: str


@router.post("/login")
def fazer_login(requisicao: RequisicaoLogin):
    return auth_controller.login(requisicao.usuario, requisicao.senha)


@router.post("/logout", status_code=204)
def fazer_logout(credenciais: CredenciaisBearer):
    auth_controller.logout(credenciais)
