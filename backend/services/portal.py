import re
from datetime import date

from banco import abrir_conexao
from models.mensalista import situacao_contrato


def _proximo_vencimento(dia: int, hoje: date) -> str:
    if hoje.day <= dia:
        return hoje.replace(day=dia).isoformat()

    ano = hoje.year + (hoje.month == 12)
    mes = 1 if hoje.month == 12 else hoje.month + 1
    return date(ano, mes, dia).isoformat()


def consultar_mensalidade(cpf: str, placa: str) -> dict:
    digitos = re.sub(r"\D", "", cpf)

    with abrir_conexao() as conexao:
        linha = conexao.execute(
            "SELECT * FROM mensalistas WHERE placa = ? AND "
            "replace(replace(cpf, '.', ''), '-', '') = ? "
            "ORDER BY status = 'cancelado', id DESC LIMIT 1",
            (placa, digitos),
        ).fetchone()

    if linha is None:
        raise KeyError("Nenhum contrato encontrado para este CPF e placa.")

    hoje = date.today()
    situacao = situacao_contrato(linha["status"], linha["data_fim"])

    return {
        "nome": linha["nome"],
        "placa": linha["placa"],
        "plano": linha["plano"],
        "valor_mensal": linha["valor_mensal"],
        "data_inicio": linha["data_inicio"],
        "data_fim": linha["data_fim"],
        "dia_vencimento": linha["dia_vencimento"],
        "situacao": situacao,
        "proximo_vencimento": (
            _proximo_vencimento(linha["dia_vencimento"], hoje)
            if situacao == "ativo"
            else None
        ),
    }
