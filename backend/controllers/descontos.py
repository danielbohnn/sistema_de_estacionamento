from controllers.comum import chamar
from services import descontos as servico


def listar_descontos():
    return servico.listar_descontos()


def salvar_desconto(dados: dict, desconto_id: int | None = None):
    return chamar(servico.salvar_desconto, dados, desconto_id)
