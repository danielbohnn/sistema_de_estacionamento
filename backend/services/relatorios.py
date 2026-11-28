from datetime import date

from banco import abrir_conexao


def gerar(inicio: date, fim: date) -> dict:
    de, ate = inicio.isoformat(), fim.isoformat()

    with abrir_conexao() as conexao:
        aprovados = (
            "FROM pagamentos WHERE status = 'aprovado' "
            "AND date(horario) BETWEEN ? AND ?"
        )

        caixa = dict(
            conexao.execute(
                "SELECT COUNT(*) AS pagamentos, "
                "COALESCE(SUM(valor_final), 0) AS total_recebido, "
                "COALESCE(SUM(valor_desconto), 0) AS total_descontos "
                + aprovados,
                (de, ate),
            ).fetchone()
        )

        caixa["por_forma"] = [
            dict(linha)
            for linha in conexao.execute(
                "SELECT forma, COUNT(*) AS quantidade, "
                "SUM(valor_final) AS total "
                + aprovados
                + " GROUP BY forma ORDER BY forma",
                (de, ate),
            )
        ]

        caixa["por_dia"] = [
            dict(linha)
            for linha in conexao.execute(
                "SELECT substr(horario, 1, 10) AS dia, COUNT(*) AS pagamentos, "
                "SUM(valor_final) AS total "
                + aprovados
                + " GROUP BY dia ORDER BY dia",
                (de, ate),
            )
        ]

        def valor(sql: str, *valores):
            return conexao.execute(sql, valores).fetchone()[0]

        patio = {
            "entradas": valor(
                "SELECT COUNT(*) FROM tickets "
                "WHERE date(horario_entrada) BETWEEN ? AND ?",
                de,
                ate,
            ),
            "saidas": valor(
                "SELECT COUNT(*) FROM tickets "
                "WHERE date(horario_saida) BETWEEN ? AND ?",
                de,
                ate,
            ),
            "veiculos_no_patio": valor(
                "SELECT COUNT(*) FROM tickets WHERE status <> 'finalizado'"
            ),
            "permanencia_media": valor(
                "SELECT AVG((julianday(horario_saida) "
                "- julianday(horario_entrada)) * 1440) FROM tickets "
                "WHERE date(horario_saida) BETWEEN ? AND ?",
                de,
                ate,
            ),
        }

        patio["vagas"] = {
            linha["status"]: linha["quantidade"]
            for linha in conexao.execute(
                "SELECT status, COUNT(*) AS quantidade "
                "FROM vagas GROUP BY status"
            )
        }

    media = patio["permanencia_media"]
    patio["permanencia_media"] = round(media) if media is not None else None

    return {
        "inicio": inicio.isoformat(),
        "fim": fim.isoformat(),
        "caixa": caixa,
        "patio": patio,
    }
