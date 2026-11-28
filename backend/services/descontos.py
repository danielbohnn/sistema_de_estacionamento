import sqlite3

from banco import abrir_conexao


def _para_dict(linha: sqlite3.Row) -> dict:
    desconto = dict(linha)
    desconto["ativo"] = bool(desconto["ativo"])
    return desconto


def listar_descontos() -> list[dict]:
    with abrir_conexao() as conexao:
        linhas = conexao.execute(
            "SELECT * FROM descontos ORDER BY codigo"
        ).fetchall()

    return [_para_dict(linha) for linha in linhas]


def buscar_ativo(conexao: sqlite3.Connection, codigo: str) -> dict:
    linha = conexao.execute(
        "SELECT * FROM descontos WHERE codigo = ? AND ativo = 1",
        (codigo.strip().upper(),),
    ).fetchone()

    if linha is None:
        raise KeyError("Desconto não encontrado ou inativo.")

    return _para_dict(linha)


def salvar_desconto(dados: dict, desconto_id: int | None = None) -> dict:
    valores = (
        dados["codigo"],
        dados["descricao"],
        dados["tipo"],
        dados["valor"],
        int(dados["ativo"]),
    )

    try:
        with abrir_conexao() as conexao:
            if desconto_id is None:
                cursor = conexao.execute(
                    "INSERT INTO descontos (codigo, descricao, tipo, valor, "
                    "ativo) VALUES (?, ?, ?, ?, ?)",
                    valores,
                )
                desconto_id = cursor.lastrowid
            else:
                cursor = conexao.execute(
                    "UPDATE descontos SET codigo = ?, descricao = ?, tipo = ?, "
                    "valor = ?, ativo = ? WHERE id = ?",
                    (*valores, desconto_id),
                )
                if cursor.rowcount == 0:
                    raise KeyError("Desconto não encontrado.")

            linha = conexao.execute(
                "SELECT * FROM descontos WHERE id = ?", (desconto_id,)
            ).fetchone()

    except sqlite3.IntegrityError as erro:
        raise ValueError("Já existe um desconto com este código.") from erro

    return _para_dict(linha)
