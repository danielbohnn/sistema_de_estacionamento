from datetime import date

from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import monthly_customer_controller
from controllers.auth_controller import UsuarioAdmin, UsuarioAtual
from models.monthly_customer import PlanoMensalista, StatusContrato

router = APIRouter(tags=["RF03 - Gerenciar Mensalistas"])


class RequisicaoMensalista(BaseModel):
    nome: str = Field(min_length=3)
    cpf: str
    telefone: str | None = None
    email: str | None = None
    placa: str
    plano: PlanoMensalista
    valor_mensal: float = Field(gt=0)
    data_inicio: date
    data_fim: date
    dia_vencimento: int = Field(ge=1, le=28)
    status: StatusContrato = StatusContrato.ATIVO


@router.get("/mensalistas")
def listar_mensalistas(usuario: UsuarioAtual):
    return {"mensalistas": monthly_customer_controller.listar_mensalistas()}


@router.post("/mensalistas", status_code=201)
def criar_mensalista(requisicao: RequisicaoMensalista, usuario: UsuarioAdmin):
    return monthly_customer_controller.criar_mensalista(requisicao.model_dump())


@router.put("/mensalistas/{mensalista_id}")
def atualizar_mensalista(
    mensalista_id: int,
    requisicao: RequisicaoMensalista,
    usuario: UsuarioAdmin,
):
    return monthly_customer_controller.atualizar_mensalista(
        mensalista_id, requisicao.model_dump()
    )


@router.delete("/mensalistas/{mensalista_id}", status_code=204)
def excluir_mensalista(mensalista_id: int, usuario: UsuarioAdmin):
    monthly_customer_controller.excluir_mensalista(mensalista_id)
