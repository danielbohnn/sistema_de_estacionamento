from fastapi import HTTPException


def chamar(operacao, *args, **kwargs):
    # KeyError vira 404 e ValueError vira 409.
    try:
        return operacao(*args, **kwargs)

    except KeyError as erro:
        raise HTTPException(status_code=404, detail=erro.args[0]) from erro

    except ValueError as erro:
        raise HTTPException(status_code=409, detail=str(erro)) from erro
