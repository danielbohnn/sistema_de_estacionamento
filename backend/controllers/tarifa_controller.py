from fastapi import HTTPException

from services import tarifa_service


def listar_tarifas():
    return tarifa_service.listar_tarifas()


def criar_tarifa(dados: dict):
    try:
        return tarifa_service.criar_tarifa(dados)

    except ValueError as erro:
        raise HTTPException(status_code=409, detail=str(erro)) from erro


def atualizar_tarifa(tarifa_id: int, dados: dict):
    try:
        return tarifa_service.atualizar_tarifa(tarifa_id, dados)

    except KeyError as erro:
        raise HTTPException(status_code=404, detail=erro.args[0]) from erro

    except ValueError as erro:
        raise HTTPException(status_code=409, detail=str(erro)) from erro
