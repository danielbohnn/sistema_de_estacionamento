from controllers.comum import chamar
from services import pagamentos as servico


def pagar(codigo: str, forma: str, operador: str, desconto, cartao):
    return chamar(servico.pagar, codigo, forma, operador, desconto, cartao)


def confirmar_pix(pagamento_id: int):
    return chamar(servico.confirmar_pix, pagamento_id)
