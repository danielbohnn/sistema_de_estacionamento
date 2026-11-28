from fastapi import APIRouter
from pydantic import BaseModel

from controllers import vagas as controlador
from controllers.autenticacao import UsuarioAtual
from models.vaga import StatusVaga, TipoVaga
from routes.validacao import Placa

router = APIRouter(tags=["RF05 - Controle de Vagas em Tempo Real"])


class RequisicaoStatus(BaseModel):
    status: StatusVaga
    placa: Placa | None = None
    mover: bool = False  # tira a placa da outra vaga em que ela estiver


@router.get("/vagas")
def listar_vagas(
    usuario: UsuarioAtual,
    andar: int | None = None,
    tipo: TipoVaga | None = None,
    status: StatusVaga | None = None,
):
    return {"vagas": controlador.listar_vagas(andar, tipo, status)}


@router.patch("/vagas/{vaga_id}/status")
def alterar_status(
    vaga_id: int, requisicao: RequisicaoStatus, usuario: UsuarioAtual
):
    return controlador.alterar_status(
        vaga_id,
        requisicao.status,
        requisicao.placa,
        usuario.usuario,
        requisicao.mover,
    )
