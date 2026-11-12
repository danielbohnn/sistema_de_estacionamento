from fastapi import APIRouter
from pydantic import BaseModel, Field, field_validator

from controllers import tarifa_controller
from controllers.auth_controller import UsuarioAdmin

router = APIRouter(tags=["RF02 - Gerenciar Tarifas"])


class RequisicaoTarifa(BaseModel):
    nome: str = Field(min_length=1, max_length=80)
    valor_primeira_hora: float = Field(ge=0)
    valor_hora_adicional: float = Field(ge=0)
    ativa: bool = True

    @field_validator("nome")
    @classmethod
    def limpar_nome(cls, nome: str) -> str:
        limpo = nome.strip()

        if not limpo:
            raise ValueError("Informe o nome da tarifa.")

        return limpo


@router.get("/tarifas")
def listar_tarifas(usuario: UsuarioAdmin):
    return {"tarifas": tarifa_controller.listar_tarifas()}


@router.post("/tarifas", status_code=201)
def criar_tarifa(requisicao: RequisicaoTarifa, usuario: UsuarioAdmin):
    return tarifa_controller.criar_tarifa(requisicao.model_dump())


@router.put("/tarifas/{tarifa_id}")
def atualizar_tarifa(
    tarifa_id: int,
    requisicao: RequisicaoTarifa,
    usuario: UsuarioAdmin,
):
    return tarifa_controller.atualizar_tarifa(
        tarifa_id, requisicao.model_dump()
    )
