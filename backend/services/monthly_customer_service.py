import sqlite3
from datetime import date

from database import abrir_conexao
from models.monthly_customer import (
    Mensalista,
    PlanoMensalista,
    StatusContrato,
)

COLUNAS = (
    "nome, cpf, telefone, email, placa, plano, valor_mensal, "
    "data_inicio, data_fim, dia_vencimento, status"
)

MENSAGEM_DUPLICADO = "CPF ou placa já vinculados a um contrato vigente."


def _para_mensalista(linha: sqlite3.Row) -> Mensalista:
    return Mensalista(
        id=linha["id"],
        nome=linha["nome"],
        cpf=linha["cpf"],
        telefone=linha["telefone"],
        email=linha["email"],
        placa=linha["placa"],
        plano=PlanoMensalista(linha["plano"]),
        valor_mensal=linha["valor_mensal"],
        data_inicio=date.fromisoformat(linha["data_inicio"]),
        data_fim=date.fromisoformat(linha["data_fim"]),
        dia_vencimento=linha["dia_vencimento"],
        status=StatusContrato(linha["status"]),
    )


def _para_parametros(dados: dict) -> tuple:
    return (
        dados["nome"],
        dados["cpf"],
        dados["telefone"],
        dados["email"],
        dados["placa"],
        dados["plano"].value,
        dados["valor_mensal"],
        dados["data_inicio"].isoformat(),
        dados["data_fim"].isoformat(),
        dados["dia_vencimento"],
        dados["status"].value,
    )


def listar_mensalistas() -> list[Mensalista]:
    with abrir_conexao() as conexao:
        linhas = conexao.execute(
            "SELECT * FROM mensalistas ORDER BY nome"
        ).fetchall()

    return [_para_mensalista(linha) for linha in linhas]


def buscar_mensalista(mensalista_id: int) -> Mensalista | None:
    with abrir_conexao() as conexao:
        linha = conexao.execute(
            "SELECT * FROM mensalistas WHERE id = ?", (mensalista_id,)
        ).fetchone()

    return _para_mensalista(linha) if linha else None


def criar_mensalista(dados: dict) -> Mensalista:
    try:
        with abrir_conexao() as conexao:
            cursor = conexao.execute(
                f"INSERT INTO mensalistas ({COLUNAS}) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                _para_parametros(dados),
            )

    except sqlite3.IntegrityError as erro:
        raise ValueError(MENSAGEM_DUPLICADO) from erro

    return buscar_mensalista(cursor.lastrowid)


def atualizar_mensalista(mensalista_id: int, dados: dict) -> Mensalista:
    try:
        with abrir_conexao() as conexao:
            cursor = conexao.execute(
                "UPDATE mensalistas SET nome = ?, cpf = ?, telefone = ?, "
                "email = ?, placa = ?, plano = ?, valor_mensal = ?, "
                "data_inicio = ?, data_fim = ?, dia_vencimento = ?, "
                "status = ? WHERE id = ?",
                (*_para_parametros(dados), mensalista_id),
            )

    except sqlite3.IntegrityError as erro:
        raise ValueError(MENSAGEM_DUPLICADO) from erro

    if cursor.rowcount == 0:
        raise KeyError("Mensalista não encontrado.")

    return buscar_mensalista(mensalista_id)


def excluir_mensalista(mensalista_id: int) -> None:
    with abrir_conexao() as conexao:
        cursor = conexao.execute(
            "DELETE FROM mensalistas WHERE id = ?", (mensalista_id,)
        )

    if cursor.rowcount == 0:
        raise KeyError("Mensalista não encontrado.")
