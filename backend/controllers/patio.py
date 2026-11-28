from controllers.comum import chamar
from services import patio as servico


def registrar_entrada(placa: str, pcd: bool, operador: str):
    return chamar(servico.registrar_entrada, placa, pcd, operador)


def consultar_ticket(codigo: str, codigo_desconto: str | None):
    return chamar(servico.consultar_ticket, codigo, codigo_desconto)


def registrar_saida(codigo: str):
    return chamar(servico.registrar_saida, codigo)
