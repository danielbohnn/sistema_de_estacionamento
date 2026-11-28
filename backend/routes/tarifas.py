from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import tarifas as controlador
from controllers.autenticacao import UsuarioAdmin

router = APIRouter(tags=["RF02 - Gerenciar Tarifas"])


class RequisicaoTarifa(BaseModel):
    nome: str = Field(min_length=1, max_length=60)
    valor_primeira_hora: float = Field(ge=0)
    valor_hora_adicional: float = Field(ge=0)
    ativa: bool = True


@router.get("/tarifas")
def listar_tarifas(usuario: UsuarioAdmin):
    return {"tarifas": controlador.listar_tarifas()}


@router.post("/tarifas", status_code=201)
def criar_tarifa(requisicao: RequisicaoTarifa, usuario: UsuarioAdmin):
    return controlador.salvar_tarifa(requisicao.model_dump())


@router.put("/tarifas/{tarifa_id}")
def alterar_tarifa(
    tarifa_id: int, requisicao: RequisicaoTarifa, usuario: UsuarioAdmin
):
    return controlador.salvar_tarifa(requisicao.model_dump(), tarifa_id)
