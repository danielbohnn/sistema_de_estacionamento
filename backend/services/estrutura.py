from banco import abrir_conexao
from models.vaga import StatusVaga, TipoVaga

STATUS_PERMITIDOS = {
    StatusVaga.DISPONIVEL,
    StatusVaga.RESERVADA,
    StatusVaga.MANUTENCAO,
}


def _ocupadas(conexao, ids: list[int]) -> list[int]:
    if not ids:
        return []

    marcas = ",".join("?" * len(ids))
    linhas = conexao.execute(
        f"SELECT id FROM vagas WHERE status = 'ocupada' AND id IN ({marcas})",
        ids,
    ).fetchall()
    return [linha["id"] for linha in linhas]


def salvar_estrutura(andares: dict[int, int]) -> None:
    # Quando sobra vaga, saem as de número maior. Vaga nova entra livre.
    with abrir_conexao() as conexao:
        remover = []
        atuais = {}
        for linha in conexao.execute("SELECT id, andar FROM vagas ORDER BY id"):
            atuais.setdefault(linha["andar"], []).append(linha["id"])

        for andar, ids in atuais.items():
            quantidade = andares.get(andar, 0)
            if len(ids) > quantidade:
                remover += ids[quantidade:]

        ocupadas = _ocupadas(conexao, remover)
        if ocupadas:
            raise ValueError(
                "Vagas ocupadas não podem ser removidas: "
                + ", ".join(map(str, ocupadas))
            )

        if remover:
            marcas = ",".join("?" * len(remover))
            conexao.execute(
                f"DELETE FROM vagas WHERE id IN ({marcas})", remover
            )

        proximo = conexao.execute(
            "SELECT COALESCE(MAX(id), 0) + 1 FROM vagas"
        ).fetchone()[0]

        for andar, quantidade in sorted(andares.items()):
            faltam = quantidade - len(atuais.get(andar, []))
            for _ in range(max(0, faltam)):
                conexao.execute(
                    "INSERT INTO vagas (id, andar) VALUES (?, ?)",
                    (proximo, andar),
                )
                proximo += 1


def alterar_em_massa(
    ids: list[int],
    tipo: TipoVaga | None = None,
    status: StatusVaga | None = None,
) -> None:
    if status is not None and status not in STATUS_PERMITIDOS:
        raise ValueError("Use livre, reservada ou em manutenção.")

    with abrir_conexao() as conexao:
        marcas = ",".join("?" * len(ids))
        existentes = conexao.execute(
            f"SELECT COUNT(*) FROM vagas WHERE id IN ({marcas})", ids
        ).fetchone()[0]

        if existentes != len(set(ids)):
            raise KeyError("Alguma vaga selecionada não existe.")

        if status is not None:
            ocupadas = _ocupadas(conexao, ids)
            if ocupadas:
                raise ValueError(
                    "Vagas ocupadas não podem mudar de status aqui: "
                    + ", ".join(map(str, ocupadas))
                )

            conexao.execute(
                "UPDATE vagas SET status = ?, placa = NULL "
                f"WHERE id IN ({marcas})",
                [status.value, *ids],
            )

        if tipo is not None:
            conexao.execute(
                f"UPDATE vagas SET tipo = ? WHERE id IN ({marcas})",
                [tipo.value, *ids],
            )
