from datetime import date

from fastapi import HTTPException

from services import relatorios as servico


def gerar(inicio: date, fim: date):
    if fim < inicio:
        raise HTTPException(status_code=422, detail="Fim antes do início.")

    return servico.gerar(inicio, fim)
