# Gateway simulado (sandbox). Para um gateway real, basta trocar estas
# três funções pelas chamadas à API do provedor.
# Cartão de teste aprovado: 4111111111111111
# Cartão de teste recusado: 4000000000000002

from datetime import date
from secrets import token_hex


def _luhn_valido(numero: str) -> bool:
    soma = 0
    for posicao, digito in enumerate(reversed(numero)):
        valor = int(digito)
        if posicao % 2 == 1:
            valor *= 2
            if valor > 9:
                valor -= 9
        soma += valor
    return soma % 10 == 0


def _validade_ok(validade: str) -> bool:
    try:
        mes, ano = validade.split("/")
        mes, ano = int(mes), 2000 + int(ano)
    except ValueError:
        return False

    hoje = date.today()
    return 1 <= mes <= 12 and (ano, mes) >= (hoje.year, hoje.month)


def autorizar_cartao(
    valor: float, numero: str, validade: str, cvv: str
) -> dict:
    tamanho_ok = numero.isdigit() and 13 <= len(numero) <= 19
    if not tamanho_ok or not _luhn_valido(numero):
        return {"aprovado": False, "motivo": "Número do cartão inválido."}

    if not _validade_ok(validade):
        return {"aprovado": False, "motivo": "Cartão vencido ou inválido."}

    if not (cvv.isdigit() and len(cvv) in (3, 4)):
        return {"aprovado": False, "motivo": "CVV inválido."}

    if numero.endswith("0002"):
        return {"aprovado": False, "motivo": "Saldo insuficiente."}

    return {"aprovado": True, "autorizacao": token_hex(4).upper()}


def criar_cobranca_pix(valor: float) -> dict:
    txid = token_hex(8).upper()
    copia_e_cola = (
        f"00020126360014BR.GOV.BCB.PIX0114ESTACIONAMENTO5204000053039865406"
        f"{valor:.2f}5802BR5915ESTACIONAMENTO6009SAO PAULO62120508{txid}6304"
    )
    return {"txid": txid, "copia_e_cola": copia_e_cola}


def confirmar_pix(txid: str) -> bool:
    # No sandbox todo Pix gerado conta como pago.
    return bool(txid)
