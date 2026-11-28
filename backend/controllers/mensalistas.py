from controllers.comum import chamar
from services import mensalistas as servico


def listar_mensalistas():
    return servico.listar_mensalistas()


def criar_mensalista(dados: dict):
    return chamar(servico.criar_mensalista, dados)


def atualizar_mensalista(mensalista_id: int, dados: dict):
    return chamar(servico.atualizar_mensalista, mensalista_id, dados)


def excluir_mensalista(mensalista_id: int) -> None:
    chamar(servico.excluir_mensalista, mensalista_id)
