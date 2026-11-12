from fastapi import HTTPException

from services import patio_service


def _chamar(operacao):
    try:
        return operacao()

    except KeyError as erro:
        raise HTTPException(status_code=404, detail=erro.args[0]) from erro

    except ValueError as erro:
        raise HTTPException(status_code=409, detail=str(erro)) from erro


def registrar_entrada(placa: str, operador: str):
    return _chamar(lambda: patio_service.registrar_entrada(placa, operador))


def consultar_ticket(codigo_barras: str):
    estadia = patio_service.buscar_por_codigo(codigo_barras.strip())

    if estadia is None:
        raise HTTPException(status_code=404, detail="Ticket não encontrado.")

    return estadia


def registrar_saida(codigo_barras: str):
    return _chamar(lambda: patio_service.registrar_saida(codigo_barras))


def confirmar_pagamento(codigo_barras: str, operador: str):
    return _chamar(
        lambda: patio_service.confirmar_pagamento(codigo_barras, operador)
    )


def liberar_saida(codigo_barras: str):
    return _chamar(lambda: patio_service.liberar_saida(codigo_barras))
