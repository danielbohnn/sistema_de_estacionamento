from controllers.comum import chamar
from services import tarifas as servico


def listar_tarifas():
    return servico.listar_tarifas()


def salvar_tarifa(dados: dict, tarifa_id: int | None = None):
    return chamar(servico.salvar_tarifa, dados, tarifa_id)
