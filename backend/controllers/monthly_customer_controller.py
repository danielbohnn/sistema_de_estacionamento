from fastapi import HTTPException

from services import monthly_customer_service


def listar_mensalistas():
    return monthly_customer_service.listar_mensalistas()


def criar_mensalista(dados: dict):
    try:
        return monthly_customer_service.criar_mensalista(dados)

    except ValueError as erro:
        raise HTTPException(status_code=409, detail=str(erro)) from erro


def atualizar_mensalista(mensalista_id: int, dados: dict):
    try:
        return monthly_customer_service.atualizar_mensalista(
            mensalista_id, dados
        )

    except KeyError as erro:
        raise HTTPException(status_code=404, detail=erro.args[0]) from erro

    except ValueError as erro:
        raise HTTPException(status_code=409, detail=str(erro)) from erro


def excluir_mensalista(mensalista_id: int) -> None:
    try:
        monthly_customer_service.excluir_mensalista(mensalista_id)

    except KeyError as erro:
        raise HTTPException(status_code=404, detail=erro.args[0]) from erro
