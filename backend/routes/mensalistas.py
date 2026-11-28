from datetime import date

from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import mensalistas as controlador
from controllers.autenticacao import UsuarioAdmin, UsuarioAtual
from models.mensalista import PlanoMensalista, StatusContrato
from routes.validacao import Placa

router = APIRouter(tags=["RF03 - Gerenciar Mensalistas"])


class RequisicaoMensalista(BaseModel):
    nome: str = Field(min_length=3)
    cpf: str
    telefone: str | None = None
    email: str | None = None
    placa: Placa
    plano: PlanoMensalista
    valor_mensal: float = Field(gt=0)
    data_inicio: date
    data_fim: date
    dia_vencimento: int = Field(ge=1, le=28)
    status: StatusContrato = StatusContrato.ATIVO


@router.get("/mensalistas")
def listar_mensalistas(usuario: UsuarioAtual):
    return {"mensalistas": controlador.listar_mensalistas()}


@router.post("/mensalistas", status_code=201)
def criar_mensalista(requisicao: RequisicaoMensalista, usuario: UsuarioAdmin):
    return controlador.criar_mensalista(requisicao.model_dump())


@router.put("/mensalistas/{mensalista_id}")
def atualizar_mensalista(
    mensalista_id: int,
    requisicao: RequisicaoMensalista,
    usuario: UsuarioAdmin,
):
    return controlador.atualizar_mensalista(
        mensalista_id, requisicao.model_dump()
    )


@router.delete("/mensalistas/{mensalista_id}", status_code=204)
def excluir_mensalista(mensalista_id: int, usuario: UsuarioAdmin):
    controlador.excluir_mensalista(mensalista_id)
