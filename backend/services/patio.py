import sqlite3
from datetime import datetime
from math import ceil
from secrets import randbelow

from banco import abrir_conexao
from models.mensalista import contrato_cobre
from services import descontos, tarifas, vagas


def agora() -> str:
    return datetime.now().replace(microsecond=0).isoformat()


def _gerar_codigo() -> str:
    return "".join(str(randbelow(10)) for _ in range(12))


def buscar_ticket(conexao: sqlite3.Connection, codigo: str) -> dict:
    linha = conexao.execute(
        "SELECT * FROM tickets WHERE codigo_barras = ?", (codigo.strip(),)
    ).fetchone()

    if linha is None:
        raise KeyError("Ticket não encontrado.")

    return dict(linha)


def abrir_ticket(
    conexao: sqlite3.Connection, placa: str, vaga_id: int, operador: str
) -> str:
    codigo = _gerar_codigo()
    conexao.execute(
        "INSERT INTO tickets (codigo_barras, placa, vaga_id, operador, "
        "horario_entrada) VALUES (?, ?, ?, ?, ?)",
        (codigo, placa, vaga_id, operador, agora()),
    )
    return codigo


# Contrato que cobre a entrada do ticket, ou None se ele paga como avulso.
def mensalista_do_ticket(
    conexao: sqlite3.Connection, ticket: dict
) -> dict | None:
    linha = conexao.execute(
        "SELECT * FROM mensalistas WHERE placa = ? AND status <> 'cancelado' "
        "ORDER BY id DESC LIMIT 1",
        (ticket["placa"],),
    ).fetchone()
    entrada = datetime.fromisoformat(ticket["horario_entrada"])

    if linha and contrato_cobre(
        linha["status"],
        linha["plano"],
        linha["data_inicio"],
        linha["data_fim"],
        entrada,
    ):
        return {"nome": linha["nome"], "plano": linha["plano"]}
    return None


def registrar_entrada(placa: str, pcd: bool, operador: str) -> dict:
    try:
        with abrir_conexao() as conexao:
            vaga_id = vagas.ocupar_para_entrada(conexao, placa, pcd)
            codigo = abrir_ticket(conexao, placa, vaga_id, operador)
            ticket = buscar_ticket(conexao, codigo)
            ticket["mensalista"] = mensalista_do_ticket(conexao, ticket)

    except sqlite3.IntegrityError as erro:
        raise ValueError("Este veículo já está no pátio.") from erro

    return ticket


def _valor_por_tempo(minutos: int, tarifa: dict) -> float:
    if minutos <= 0:
        return 0.0

    horas_adicionais = ceil(max(0, minutos - 60) / 60)
    return (
        tarifa["valor_primeira_hora"]
        + horas_adicionais * tarifa["valor_hora_adicional"]
    )


def calcular(
    conexao: sqlite3.Connection, ticket: dict, codigo_desconto: str | None
) -> dict:
    entrada = datetime.fromisoformat(ticket["horario_entrada"])
    # Arredonda para cima: mesmo com segundos já cobra a primeira hora.
    segundos = (datetime.now() - entrada).total_seconds()
    minutos = max(1, ceil(segundos / 60))

    calculo = {
        "minutos": minutos,
        "tarifa": None,
        "desconto": None,
        "valor_bruto": 0.0,
        "valor_desconto": 0.0,
        "valor_final": 0.0,
    }

    if mensalista_do_ticket(conexao, ticket):
        return calculo

    tarifa = tarifas.tarifa_ativa(conexao)
    if tarifa is None:
        raise ValueError("Não há tarifa ativa. Cadastre uma em Tarifas.")

    calculo["tarifa"] = tarifa
    bruto = _valor_por_tempo(minutos, tarifa)
    final = bruto

    if codigo_desconto:
        desconto = descontos.buscar_ativo(conexao, codigo_desconto)
        calculo["desconto"] = desconto

        if desconto["tipo"] == "minutos":
            final = _valor_por_tempo(minutos - int(desconto["valor"]), tarifa)
        elif desconto["tipo"] == "percentual":
            final = bruto * (1 - min(desconto["valor"], 100) / 100)
        else:
            final = bruto - desconto["valor"]

    final = round(max(0.0, final), 2)
    calculo["valor_bruto"] = round(bruto, 2)
    calculo["valor_final"] = final
    calculo["valor_desconto"] = round(calculo["valor_bruto"] - final, 2)
    return calculo


def consultar_ticket(codigo: str, codigo_desconto: str | None = None) -> dict:
    with abrir_conexao() as conexao:
        ticket = buscar_ticket(conexao, codigo)
        ticket["mensalista"] = mensalista_do_ticket(conexao, ticket)

        if ticket["status"] == "aberto":
            ticket["calculo"] = calcular(conexao, ticket, codigo_desconto)
        else:
            linha = conexao.execute(
                "SELECT * FROM pagamentos WHERE ticket_id = ? "
                "AND status = 'aprovado'",
                (ticket["id"],),
            ).fetchone()
            ticket["pagamento"] = dict(linha) if linha else None

    return ticket


def registrar_saida(codigo: str) -> dict:
    with abrir_conexao() as conexao:
        ticket = buscar_ticket(conexao, codigo)
        # Mensalista dentro do plano sai direto, sem passar no caixa.
        if (
            ticket["status"] == "aberto"
            and mensalista_do_ticket(conexao, ticket) is None
        ):
            raise ValueError("Pagamento não confirmado. Dirija-se ao caixa.")

        if ticket["status"] == "finalizado":
            raise ValueError("Este ticket já foi usado para sair.")

        conexao.execute(
            "UPDATE tickets SET status = 'finalizado', horario_saida = ? "
            "WHERE id = ?",
            (agora(), ticket["id"]),
        )
        vagas.liberar_da_saida(conexao, ticket["placa"])

    return consultar_ticket(codigo)
