from controllers.comum import chamar
from services import estrutura as servico


def salvar_estrutura(andares: dict[int, int]):
    return chamar(servico.salvar_estrutura, andares)


def alterar_em_massa(ids: list[int], tipo, status):
    return chamar(servico.alterar_em_massa, ids, tipo, status)
