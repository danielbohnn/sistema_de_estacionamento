from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from models.user import PerfilUsuario, Usuario
from services import auth_service

esquema_bearer = HTTPBearer(auto_error=False)
CredenciaisBearer = Annotated[
    HTTPAuthorizationCredentials | None, Depends(esquema_bearer)
]


def login(usuario: str, senha: str) -> dict:
    try:
        token, encontrado = auth_service.login(usuario, senha)

    except ValueError as erro:
        raise HTTPException(status_code=401, detail=str(erro)) from erro

    return {
        "token": token,
        "usuario": encontrado.usuario,
        "nome": encontrado.nome,
        "perfil": encontrado.perfil.value,
    }


def logout(credenciais: CredenciaisBearer) -> None:
    if credenciais is not None:
        auth_service.logout(credenciais.credentials)


def obter_usuario_atual(credenciais: CredenciaisBearer) -> Usuario:
    """Identifica o usuário logado pelo cabeçalho ``Authorization: Bearer``."""
    usuario = None

    if credenciais is not None:
        usuario = auth_service.buscar_usuario_por_token(credenciais.credentials)

    if usuario is None:
        raise HTTPException(status_code=401, detail="Não autenticado.")

    return usuario


UsuarioAtual = Annotated[Usuario, Depends(obter_usuario_atual)]


def exigir_admin(usuario: UsuarioAtual) -> Usuario:
    if usuario.perfil != PerfilUsuario.ADMIN:
        raise HTTPException(
            status_code=403, detail="Acesso restrito ao Administrador."
        )

    return usuario


UsuarioAdmin = Annotated[Usuario, Depends(exigir_admin)]
