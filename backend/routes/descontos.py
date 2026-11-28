from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field, field_validator

from controllers import descontos as controlador
from controllers.autenticacao import UsuarioAdmin

router = APIRouter(tags=["RF08 - Aplicar Desconto"])


class RequisicaoDesconto(BaseModel):
    codigo: str = Field(min_length=2, max_length=20)
    descricao: str = Field(min_length=1, max_length=80)
    tipo: Literal["percentual", "valor", "minutos"]
    valor: float = Field(gt=0)
    ativo: bool = True

    @field_validator("codigo")
    @classmethod
    def padronizar_codigo(cls, codigo: str) -> str:
        return codigo.strip().upper()


@router.get("/descontos")
def listar_descontos(usuario: UsuarioAdmin):
    return {"descontos": controlador.listar_descontos()}


@router.post("/descontos", status_code=201)
def criar_desconto(requisicao: RequisicaoDesconto, usuario: UsuarioAdmin):
    return controlador.salvar_desconto(requisicao.model_dump())


@router.put("/descontos/{desconto_id}")
def alterar_desconto(
    desconto_id: int, requisicao: RequisicaoDesconto, usuario: UsuarioAdmin
):
    return controlador.salvar_desconto(requisicao.model_dump(), desconto_id)
