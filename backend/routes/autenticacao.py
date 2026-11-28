from fastapi import APIRouter
from pydantic import BaseModel

from controllers import autenticacao as controlador
from controllers.autenticacao import CredenciaisBearer

router = APIRouter(tags=["RF01 - Autenticar Usuário"])


class RequisicaoLogin(BaseModel):
    usuario: str
    senha: str


@router.post("/login")
def fazer_login(requisicao: RequisicaoLogin):
    return controlador.login(requisicao.usuario, requisicao.senha)


@router.post("/logout", status_code=204)
def fazer_logout(credenciais: CredenciaisBearer):
    controlador.logout(credenciais)
