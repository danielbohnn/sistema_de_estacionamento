import sqlite3
from datetime import datetime

from banco import abrir_conexao
from models.mensalista import motivo_cobranca, situacao_contrato
from models.vaga import StatusVaga, TipoVaga, Vaga
from services import patio

# Cada vaga com o ticket em aberto e o contrato de mensalista da placa.
CONSULTA_VAGAS = """
    SELECT v.*,
           t.codigo_barras AS ticket, t.horario_entrada AS t_entrada,
           m.nome AS m_nome, m.plano AS m_plano, m.status AS m_status,
           m.data_inicio AS m_inicio, m.data_fim AS m_fim
      FROM vagas v
      LEFT JOIN tickets t ON t.placa = v.placa AND t.status <> 'finalizado'
      LEFT JOIN mensalistas m ON m.id = (
           SELECT id FROM mensalistas
            WHERE placa = v.placa AND status <> 'cancelado'
            ORDER BY id DESC LIMIT 1)
"""

# Pátio da primeira execução. Depois o admin muda pela tela Estrutura.
ESTRUTURA_INICIAL = {1: 12, 2: 12}
PCD_POR_ANDAR = 2


def criar_vagas_padrao() -> None:
    with abrir_conexao() as conexao:
        if conexao.execute("SELECT 1 FROM vagas LIMIT 1").fetchone():
            return

        vaga_id = 1
        for andar, quantidade in ESTRUTURA_INICIAL.items():
            for posicao in range(quantidade):
                pcd = posicao < PCD_POR_ANDAR
                tipo = TipoVaga.PCD if pcd else TipoVaga.PADRAO
                conexao.execute(
                    "INSERT INTO vagas (id, andar, tipo) VALUES (?, ?, ?)",
                    (vaga_id, andar, tipo.value),
                )
                vaga_id += 1


def para_vaga(linha: sqlite3.Row) -> Vaga:
    return Vaga(
        id=linha["id"],
        andar=linha["andar"],
        tipo=TipoVaga(linha["tipo"]),
        status=StatusVaga(linha["status"]),
        placa=linha["placa"],
        ticket=linha["ticket"],
        mensalista=(
            {
                "nome": linha["m_nome"],
                "plano": linha["m_plano"],
                "situacao": situacao_contrato(
                    linha["m_status"], linha["m_fim"]
                ),
                # Preenchido quando essa entrada vai ser cobrada como avulso.
                "cobranca": motivo_cobranca(
                    linha["m_status"],
                    linha["m_plano"],
                    linha["m_inicio"],
                    linha["m_fim"],
                    datetime.fromisoformat(linha["t_entrada"])
                    if linha["t_entrada"]
                    else datetime.now(),
                ),
            }
            if linha["m_nome"]
            else None
        ),
    )


def listar_vagas(
    andar: int | None = None,
    tipo: TipoVaga | None = None,
    status: StatusVaga | None = None,
) -> list[Vaga]:
    filtros, valores = [], []

    if andar is not None:
        filtros.append("andar = ?")
        valores.append(andar)

    if tipo is not None:
        filtros.append("tipo = ?")
        valores.append(tipo.value)

    if status is not None:
        filtros.append("status = ?")
        valores.append(status.value)

    onde = f" WHERE {' AND '.join(filtros)}" if filtros else ""

    with abrir_conexao() as conexao:
        linhas = conexao.execute(
            f"SELECT * FROM ({CONSULTA_VAGAS}){onde} ORDER BY andar, id",
            valores,
        ).fetchall()

    return [para_vaga(linha) for linha in linhas]


def _buscar(conexao: sqlite3.Connection, vaga_id: int) -> Vaga:
    linha = conexao.execute(
        f"SELECT * FROM ({CONSULTA_VAGAS}) WHERE id = ?", (vaga_id,)
    ).fetchone()

    if linha is None:
        raise KeyError("Vaga não encontrada.")

    return para_vaga(linha)


def alterar_status(
    vaga_id: int,
    status: StatusVaga,
    placa: str | None,
    operador: str,
    mover: bool = False,
) -> Vaga:
    try:
        with abrir_conexao() as conexao:
            vaga = _buscar(conexao, vaga_id)
            placa_anterior = vaga.placa
            liberando = vaga.status == StatusVaga.OCUPADA
            vaga.alterar_status(status, placa)
            ocupando = status == StatusVaga.OCUPADA

            if ocupando:
                outra = conexao.execute(
                    "SELECT id FROM vagas WHERE placa = ? AND id <> ?",
                    (vaga.placa, vaga.id),
                ).fetchone()
                if outra and not mover:
                    raise ValueError(
                        f"Esta placa já está na vaga {outra['id']:02d}."
                    )
                if outra:
                    conexao.execute(
                        "UPDATE vagas SET status = 'disponivel', placa = NULL "
                        "WHERE id = ?",
                        (outra["id"],),
                    )

            conexao.execute(
                "UPDATE vagas SET status = ?, placa = ? WHERE id = ?",
                (vaga.status.value, vaga.placa, vaga.id),
            )

            # O ticket acompanha o carro. Placa sem ticket em aberto ganha um.
            if ocupando:
                movidos = conexao.execute(
                    "UPDATE tickets SET vaga_id = ? "
                    "WHERE placa = ? AND status <> 'finalizado'",
                    (vaga.id, vaga.placa),
                ).rowcount
                if not movidos:
                    patio.abrir_ticket(conexao, vaga.placa, vaga.id, operador)

            # Liberar na mão encerra o ticket em aberto dessa placa, sem
            # cobrança (a tela de vagas pede confirmação antes).
            if liberando and status == StatusVaga.DISPONIVEL:
                conexao.execute(
                    "UPDATE tickets SET status = 'finalizado', "
                    "horario_saida = ? "
                    "WHERE placa = ? AND status <> 'finalizado'",
                    (patio.agora(), placa_anterior),
                )

            vaga = _buscar(conexao, vaga_id)

    except sqlite3.IntegrityError as erro:
        raise ValueError("Esta placa já está em outra vaga.") from erro

    return vaga


def ocupar_para_entrada(
    conexao: sqlite3.Connection, placa: str, pcd: bool
) -> int:
    # Usa a vaga reservada para essa placa ou a primeira livre do tipo.
    linha = conexao.execute(
        "SELECT id FROM vagas WHERE status = 'reservada' AND placa = ?",
        (placa,),
    ).fetchone()

    if linha is None:
        tipo = TipoVaga.PCD if pcd else TipoVaga.PADRAO
        linha = conexao.execute(
            "SELECT id FROM vagas WHERE status = 'disponivel' AND tipo = ? "
            "ORDER BY andar, id LIMIT 1",
            (tipo.value,),
        ).fetchone()

    if linha is None:
        raise ValueError("Não há vaga livre para este tipo de veículo.")

    conexao.execute(
        "UPDATE vagas SET status = 'ocupada', placa = ? WHERE id = ?",
        (placa, linha["id"]),
    )
    return linha["id"]


def liberar_da_saida(conexao: sqlite3.Connection, placa: str) -> None:
    conexao.execute(
        "UPDATE vagas SET status = 'disponivel', placa = NULL "
        "WHERE status = 'ocupada' AND placa = ?",
        (placa,),
    )
