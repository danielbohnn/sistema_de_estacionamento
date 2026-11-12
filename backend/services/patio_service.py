import sqlite3
from datetime import datetime
from math import ceil
from secrets import choice

from database import abrir_conexao
from models.estadia import Estadia, StatusTicket, Ticket

_DIGITOS = "0123456789"

_SQL_ESTADIA = """
SELECT
    r.id,
    r.placa,
    r.horario_entrada,
    r.horario_saida,
    r.usuario_operador,
    r.tarifa_id,
    r.valor_devido,
    t.id AS ticket_id,
    t.codigo_barras,
    t.horario_emissao,
    t.status,
    t.horario_pagamento,
    t.operador_pagamento,
    t.horario_liberacao
FROM tickets AS t
JOIN registros_estacionamento AS r ON r.id = t.registro_id
"""


def normalizar_placa(placa: str) -> str:
    limpa = "".join(
        caractere for caractere in placa.upper() if caractere.isalnum()
    )

    if len(limpa) != 7:
        raise ValueError("Placa inválida.")

    return limpa


def _agora() -> str:
    return datetime.now().replace(microsecond=0).isoformat()


def _minutos_entre(entrada: str, saida: str) -> int:
    delta = datetime.fromisoformat(saida) - datetime.fromisoformat(entrada)

    if delta.total_seconds() < 0:
        raise ValueError("Horário de saída anterior à entrada.")

    return int(delta.total_seconds() // 60)


def _horas_adicionais(minutos: int) -> int:
    if minutos <= 60:
        return 0

    return ceil((minutos - 60) / 60)


def calcular_valor(
    horario_entrada: str,
    horario_saida: str,
    valor_primeira_hora: float,
    valor_hora_adicional: float,
) -> tuple[int, int, float]:
    """Cobra a primeira hora e cada hora seguinte, arredondada para cima."""
    minutos = _minutos_entre(horario_entrada, horario_saida)
    adicionais = _horas_adicionais(minutos)
    valor = valor_primeira_hora + adicionais * valor_hora_adicional

    return minutos, adicionais, round(valor, 2)


def _para_estadia(linha: sqlite3.Row) -> Estadia:
    minutos = None
    adicionais = None

    if linha["horario_saida"] is not None:
        minutos = _minutos_entre(
            linha["horario_entrada"], linha["horario_saida"]
        )
        adicionais = _horas_adicionais(minutos)

    return Estadia(
        id=linha["id"],
        placa=linha["placa"],
        horario_entrada=linha["horario_entrada"],
        horario_saida=linha["horario_saida"],
        usuario_operador=linha["usuario_operador"],
        tarifa_id=linha["tarifa_id"],
        valor_devido=linha["valor_devido"],
        minutos=minutos,
        horas_adicionais=adicionais,
        ticket=Ticket(
            id=linha["ticket_id"],
            registro_id=linha["id"],
            codigo_barras=linha["codigo_barras"],
            horario_emissao=linha["horario_emissao"],
            status=StatusTicket(linha["status"]),
            horario_pagamento=linha["horario_pagamento"],
            operador_pagamento=linha["operador_pagamento"],
            horario_liberacao=linha["horario_liberacao"],
        ),
    )


def _buscar_linha(conexao: sqlite3.Connection, codigo: str) -> sqlite3.Row:
    linha = conexao.execute(
        _SQL_ESTADIA + " WHERE t.codigo_barras = ?", (codigo,)
    ).fetchone()

    if linha is None:
        raise KeyError("Ticket não encontrado.")

    return linha


def buscar_por_codigo(codigo: str) -> Estadia | None:
    with abrir_conexao() as conexao:
        linha = conexao.execute(
            _SQL_ESTADIA + " WHERE t.codigo_barras = ?", (codigo,)
        ).fetchone()

    return _para_estadia(linha) if linha else None


def _gerar_codigo() -> str:
    return "".join(choice(_DIGITOS) for _ in range(12))


def _inserir_ticket(
    conexao: sqlite3.Connection, registro_id: int, horario: str
) -> None:
    for _ in range(5):
        try:
            conexao.execute(
                "INSERT INTO tickets (registro_id, codigo_barras, "
                "horario_emissao) VALUES (?, ?, ?)",
                (registro_id, _gerar_codigo(), horario),
            )
            return

        except sqlite3.IntegrityError:
            continue

    raise ValueError("Não foi possível emitir o código de barras.")


def registrar_entrada(placa: str, operador: str) -> Estadia:
    placa = normalizar_placa(placa)
    horario = _agora()

    try:
        with abrir_conexao() as conexao:
            cursor = conexao.execute(
                "INSERT INTO registros_estacionamento "
                "(placa, horario_entrada, usuario_operador) "
                "VALUES (?, ?, ?)",
                (placa, horario, operador),
            )
            _inserir_ticket(conexao, cursor.lastrowid, horario)
            linha = conexao.execute(
                _SQL_ESTADIA + " WHERE r.id = ?", (cursor.lastrowid,)
            ).fetchone()

    except sqlite3.IntegrityError as erro:
        if "FOREIGN KEY" in str(erro).upper():
            raise ValueError("Operador não encontrado.") from erro

        raise ValueError("Veículo já possui entrada em aberto.") from erro

    return _para_estadia(linha)


def registrar_saida(codigo_barras: str) -> Estadia:
    with abrir_conexao() as conexao:
        linha = _buscar_linha(conexao, codigo_barras.strip())

        if linha["horario_saida"] is not None or linha["status"] != "emitido":
            raise ValueError("Saída já registrada.")

        tarifa = conexao.execute(
            "SELECT * FROM tarifas WHERE ativa = 1"
        ).fetchone()

        if tarifa is None:
            raise ValueError("Não há tarifa ativa.")

        horario_saida = _agora()
        _, _, valor = calcular_valor(
            linha["horario_entrada"],
            horario_saida,
            tarifa["valor_primeira_hora"],
            tarifa["valor_hora_adicional"],
        )
        atualizado = conexao.execute(
            "UPDATE registros_estacionamento SET horario_saida = ?, "
            "tarifa_id = ?, valor_devido = ? "
            "WHERE id = ? AND horario_saida IS NULL",
            (horario_saida, tarifa["id"], valor, linha["id"]),
        )

        if atualizado.rowcount == 0:
            raise ValueError("Saída já registrada.")

        codigo = linha["codigo_barras"]

    estadia = buscar_por_codigo(codigo)

    if estadia is None:
        raise KeyError("Ticket não encontrado.")

    return estadia


def confirmar_pagamento(codigo_barras: str, operador: str) -> Estadia:
    horario = _agora()

    with abrir_conexao() as conexao:
        linha = _buscar_linha(conexao, codigo_barras.strip())

        if linha["status"] == StatusTicket.PAGO.value:
            raise ValueError("Pagamento já confirmado.")

        if linha["status"] == StatusTicket.SAIDA_LIBERADA.value:
            raise ValueError("Saída já liberada.")

        if linha["horario_saida"] is None or linha["valor_devido"] is None:
            raise ValueError("Registre a saída antes de confirmar o pagamento.")

        codigo = linha["codigo_barras"]
        atualizado = conexao.execute(
            "UPDATE tickets SET status = 'pago', horario_pagamento = ?, "
            "operador_pagamento = ? "
            "WHERE codigo_barras = ? AND status = 'emitido'",
            (horario, operador, codigo),
        )

        if atualizado.rowcount == 0:
            raise ValueError("Pagamento já confirmado.")

    estadia = buscar_por_codigo(codigo)

    if estadia is None:
        raise KeyError("Ticket não encontrado.")

    return estadia


def liberar_saida(codigo_barras: str) -> Estadia:
    with abrir_conexao() as conexao:
        linha = _buscar_linha(conexao, codigo_barras.strip())

        if linha["status"] == StatusTicket.SAIDA_LIBERADA.value:
            return _para_estadia(linha)

        if linha["status"] != StatusTicket.PAGO.value:
            raise ValueError("Pagamento não confirmado.")

        codigo = linha["codigo_barras"]
        atualizado = conexao.execute(
            "UPDATE tickets SET status = 'saida_liberada', "
            "horario_liberacao = ? "
            "WHERE codigo_barras = ? AND status = 'pago'",
            (_agora(), codigo),
        )

        if atualizado.rowcount == 0:
            raise ValueError("Pagamento não confirmado.")

    estadia = buscar_por_codigo(codigo)

    if estadia is None:
        raise KeyError("Ticket não encontrado.")

    return estadia
