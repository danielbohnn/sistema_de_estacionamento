import sqlite3

from database import abrir_conexao
from models.tarifa import Tarifa


def _para_tarifa(linha: sqlite3.Row) -> Tarifa:
    return Tarifa(
        id=linha["id"],
        nome=linha["nome"],
        valor_primeira_hora=linha["valor_primeira_hora"],
        valor_hora_adicional=linha["valor_hora_adicional"],
        ativa=bool(linha["ativa"]),
    )


def _parametros(dados: dict) -> tuple:
    return (
        dados["nome"].strip(),
        dados["valor_primeira_hora"],
        dados["valor_hora_adicional"],
        1 if dados["ativa"] else 0,
    )


def listar_tarifas() -> list[Tarifa]:
    with abrir_conexao() as conexao:
        linhas = conexao.execute("SELECT * FROM tarifas ORDER BY id").fetchall()

    return [_para_tarifa(linha) for linha in linhas]


def buscar_tarifa(tarifa_id: int) -> Tarifa | None:
    with abrir_conexao() as conexao:
        linha = conexao.execute(
            "SELECT * FROM tarifas WHERE id = ?", (tarifa_id,)
        ).fetchone()

    return _para_tarifa(linha) if linha else None


def _desativar_outras(conexao: sqlite3.Connection, exceto_id: int | None):
    if exceto_id is None:
        conexao.execute("UPDATE tarifas SET ativa = 0 WHERE ativa = 1")
        return

    conexao.execute(
        "UPDATE tarifas SET ativa = 0 WHERE ativa = 1 AND id != ?",
        (exceto_id,),
    )


def criar_tarifa(dados: dict) -> Tarifa:
    try:
        with abrir_conexao() as conexao:
            if dados["ativa"]:
                _desativar_outras(conexao, None)

            cursor = conexao.execute(
                "INSERT INTO tarifas (nome, valor_primeira_hora, "
                "valor_hora_adicional, ativa) VALUES (?, ?, ?, ?)",
                _parametros(dados),
            )
            tarifa_id = cursor.lastrowid

    except sqlite3.IntegrityError as erro:
        raise ValueError("Já existe uma tarifa ativa.") from erro

    return buscar_tarifa(tarifa_id)


def atualizar_tarifa(tarifa_id: int, dados: dict) -> Tarifa:
    try:
        with abrir_conexao() as conexao:
            existe = conexao.execute(
                "SELECT id FROM tarifas WHERE id = ?", (tarifa_id,)
            ).fetchone()

            if existe is None:
                raise KeyError("Tarifa não encontrada.")

            if dados["ativa"]:
                _desativar_outras(conexao, tarifa_id)

            conexao.execute(
                "UPDATE tarifas SET nome = ?, valor_primeira_hora = ?, "
                "valor_hora_adicional = ?, ativa = ? WHERE id = ?",
                (*_parametros(dados), tarifa_id),
            )

    except sqlite3.IntegrityError as erro:
        raise ValueError("Já existe uma tarifa ativa.") from erro

    return buscar_tarifa(tarifa_id)
