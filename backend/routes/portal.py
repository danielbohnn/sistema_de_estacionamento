from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import portal as controlador
from routes.validacao import Placa

router = APIRouter(tags=["RF10 - Consultar Status da Mensalidade"])


class RequisicaoConsulta(BaseModel):
    cpf: str = Field(min_length=11, max_length=14)
    placa: Placa


@router.post("/portal/mensalidade")
def consultar_mensalidade(requisicao: RequisicaoConsulta):
    return controlador.consultar_mensalidade(requisicao.cpf, requisicao.placa)
