import sqlite3

from banco import abrir_conexao


def _para_dict(linha: sqlite3.Row) -> dict:
    tarifa = dict(linha)
    tarifa["ativa"] = bool(tarifa["ativa"])
    return tarifa


def listar_tarifas() -> list[dict]:
    with abrir_conexao() as conexao:
        linhas = conexao.execute("SELECT * FROM tarifas ORDER BY id").fetchall()

    return [_para_dict(linha) for linha in linhas]


def tarifa_ativa(conexao: sqlite3.Connection) -> dict | None:
    linha = conexao.execute("SELECT * FROM tarifas WHERE ativa = 1").fetchone()
    return _para_dict(linha) if linha else None


def salvar_tarifa(dados: dict, tarifa_id: int | None = None) -> dict:
    valores = (
        dados["nome"],
        dados["valor_primeira_hora"],
        dados["valor_hora_adicional"],
        int(dados["ativa"]),
    )

    with abrir_conexao() as conexao:
        if dados["ativa"]:
            conexao.execute(
                "UPDATE tarifas SET ativa = 0 WHERE id IS NOT ?", (tarifa_id,)
            )

        if tarifa_id is None:
            cursor = conexao.execute(
                "INSERT INTO tarifas (nome, valor_primeira_hora, "
                "valor_hora_adicional, ativa) VALUES (?, ?, ?, ?)",
                valores,
            )
            tarifa_id = cursor.lastrowid
        else:
            cursor = conexao.execute(
                "UPDATE tarifas SET nome = ?, valor_primeira_hora = ?, "
                "valor_hora_adicional = ?, ativa = ? WHERE id = ?",
                (*valores, tarifa_id),
            )
            if cursor.rowcount == 0:
                raise KeyError("Tarifa não encontrada.")

        linha = conexao.execute(
            "SELECT * FROM tarifas WHERE id = ?", (tarifa_id,)
        ).fetchone()

    return _para_dict(linha)
