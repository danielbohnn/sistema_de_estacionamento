from controllers.comum import chamar
from models.vaga import StatusVaga, TipoVaga
from services import vagas as servico


def listar_vagas(
    andar: int | None,
    tipo: TipoVaga | None,
    status: StatusVaga | None,
):
    return servico.listar_vagas(andar, tipo, status)


def alterar_status(
    vaga_id: int,
    status: StatusVaga,
    placa: str | None,
    operador: str,
    mover: bool,
):
    return chamar(
        servico.alterar_status, vaga_id, status, placa, operador, mover
    )
