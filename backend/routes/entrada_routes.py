from fastapi import APIRouter
from pydantic import BaseModel, Field, field_validator

from controllers import patio_controller
from controllers.auth_controller import UsuarioAtual
from services.patio_service import normalizar_placa

router = APIRouter(tags=["RF04 - Registrar Entrada de Veículo"])


class RequisicaoEntrada(BaseModel):
    placa: str = Field(min_length=1)

    @field_validator("placa")
    @classmethod
    def validar_placa(cls, placa: str) -> str:
        return normalizar_placa(placa)


class RequisicaoCodigo(BaseModel):
    codigo_barras: str = Field(min_length=1)

    @field_validator("codigo_barras")
    @classmethod
    def limpar_codigo(cls, codigo: str) -> str:
        limpo = codigo.strip()

        if not limpo:
            raise ValueError("Código de barras inválido.")

        return limpo


@router.post("/entradas", status_code=201)
def registrar_entrada(requisicao: RequisicaoEntrada, usuario: UsuarioAtual):
    return patio_controller.registrar_entrada(requisicao.placa, usuario.usuario)


@router.get("/tickets/{codigo_barras}")
def consultar_ticket(codigo_barras: str, usuario: UsuarioAtual):
    return patio_controller.consultar_ticket(codigo_barras)


@router.post("/tickets/pagamento")
def confirmar_pagamento(requisicao: RequisicaoCodigo, usuario: UsuarioAtual):
    return patio_controller.confirmar_pagamento(
        requisicao.codigo_barras, usuario.usuario
    )


@router.post("/catraca/saida")
def liberar_saida(requisicao: RequisicaoCodigo):
    return patio_controller.liberar_saida(requisicao.codigo_barras)
