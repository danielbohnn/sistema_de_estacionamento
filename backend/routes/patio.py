from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import patio as controlador
from controllers.autenticacao import UsuarioAtual
from routes.validacao import Placa

router = APIRouter(tags=["RF04 e RF06 - Entrada, Ticket e Saída"])


class RequisicaoEntrada(BaseModel):
    placa: Placa
    pcd: bool = False


class RequisicaoSaida(BaseModel):
    codigo_barras: str = Field(min_length=1)


@router.post("/entradas", status_code=201)
def registrar_entrada(requisicao: RequisicaoEntrada, usuario: UsuarioAtual):
    return controlador.registrar_entrada(
        requisicao.placa, requisicao.pcd, usuario.usuario
    )


@router.get("/tickets/{codigo_barras}")
def consultar_ticket(
    codigo_barras: str, usuario: UsuarioAtual, desconto: str | None = None
):
    return controlador.consultar_ticket(codigo_barras, desconto)


@router.post("/saidas")
def registrar_saida(requisicao: RequisicaoSaida, usuario: UsuarioAtual):
    return controlador.registrar_saida(requisicao.codigo_barras)
