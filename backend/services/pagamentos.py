from banco import abrir_conexao
from services import gateway_pagamento as gateway
from services.patio import agora, buscar_ticket, calcular


def _inserir(conexao, ticket: dict, calculo: dict, dados: dict) -> int:
    desconto = calculo["desconto"]
    tarifa = calculo["tarifa"]
    cursor = conexao.execute(
        "INSERT INTO pagamentos (ticket_id, forma, status, minutos, "
        "valor_bruto, valor_desconto, valor_final, tarifa_id, desconto_id, "
        "codigo_autorizacao, final_cartao, pix_copia_e_cola, operador, "
        "horario) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            ticket["id"],
            dados["forma"],
            dados["status"],
            calculo["minutos"],
            calculo["valor_bruto"],
            calculo["valor_desconto"],
            calculo["valor_final"],
            tarifa["id"] if tarifa else None,
            desconto["id"] if desconto else None,
            dados.get("autorizacao"),
            dados.get("final_cartao"),
            dados.get("copia_e_cola"),
            dados["operador"],
            agora(),
        ),
    )
    return cursor.lastrowid


def _marcar_pago(conexao, ticket_id: int) -> None:
    conexao.execute(
        "UPDATE tickets SET status = 'pago' WHERE id = ?", (ticket_id,)
    )


def _buscar(conexao, pagamento_id: int) -> dict:
    return dict(
        conexao.execute(
            "SELECT * FROM pagamentos WHERE id = ?", (pagamento_id,)
        ).fetchone()
    )


def pagar(
    codigo_barras: str,
    forma: str,
    operador: str,
    codigo_desconto: str | None = None,
    cartao: dict | None = None,
) -> dict:
    with abrir_conexao() as conexao:
        ticket = buscar_ticket(conexao, codigo_barras)

        if ticket["status"] != "aberto":
            raise ValueError("Este ticket já foi pago.")

        calculo = calcular(conexao, ticket, codigo_desconto)
        dados = {"forma": forma, "operador": operador}

        if calculo["valor_final"] == 0:
            if forma != "isento":
                raise ValueError("Nada a pagar: use a liberação sem cobrança.")
            dados["status"] = "aprovado"

        elif forma == "isento":
            raise ValueError("Há valor a pagar. Escolha Cartão ou Pix.")

        elif forma == "cartao":
            if not cartao:
                raise ValueError("Informe os dados do cartão.")

            resposta = gateway.autorizar_cartao(
                calculo["valor_final"],
                cartao["numero"],
                cartao["validade"],
                cartao["cvv"],
            )
            dados["status"] = "aprovado" if resposta["aprovado"] else "recusado"
            dados["autorizacao"] = resposta.get("autorizacao")
            dados["final_cartao"] = cartao["numero"][-4:]
            dados["motivo"] = resposta.get("motivo")

        else:
            cobranca = gateway.criar_cobranca_pix(calculo["valor_final"])
            dados["status"] = "pendente"
            dados["autorizacao"] = cobranca["txid"]
            dados["copia_e_cola"] = cobranca["copia_e_cola"]

        pagamento_id = _inserir(conexao, ticket, calculo, dados)

        if dados["status"] == "aprovado":
            _marcar_pago(conexao, ticket["id"])

        pagamento = _buscar(conexao, pagamento_id)

    pagamento["motivo"] = dados.get("motivo")
    return pagamento


def confirmar_pix(pagamento_id: int) -> dict:
    with abrir_conexao() as conexao:
        linha = conexao.execute(
            "SELECT p.*, t.status AS status_ticket FROM pagamentos p "
            "JOIN tickets t ON t.id = p.ticket_id WHERE p.id = ?",
            (pagamento_id,),
        ).fetchone()

        if linha is None:
            raise KeyError("Pagamento não encontrado.")

        if linha["forma"] != "pix" or linha["status"] != "pendente":
            raise ValueError("Este pagamento não é um Pix pendente.")

        if linha["status_ticket"] != "aberto":
            raise ValueError("Este ticket já foi pago.")

        if not gateway.confirmar_pix(linha["codigo_autorizacao"]):
            raise ValueError("O gateway ainda não confirmou este Pix.")

        conexao.execute(
            "UPDATE pagamentos SET status = 'aprovado' WHERE id = ?",
            (pagamento_id,),
        )
        _marcar_pago(conexao, linha["ticket_id"])
        return _buscar(conexao, pagamento_id)
