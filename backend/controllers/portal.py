from controllers.comum import chamar
from services import portal as servico


def consultar_mensalidade(cpf: str, placa: str):
    return chamar(servico.consultar_mensalidade, cpf, placa)
