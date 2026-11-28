from dataclasses import dataclass
from datetime import date, datetime
from enum import Enum


class PlanoMensalista(Enum):
    DIURNO = "diurno"
    NOTURNO = "noturno"
    INTEGRAL = "integral"


class StatusContrato(Enum):
    ATIVO = "ativo"
    SUSPENSO = "suspenso"
    CANCELADO = "cancelado"


# Contrato ativo com a data de término no passado aparece como vencido.
def situacao_contrato(status: str, data_fim: str) -> str:
    if status == "ativo" and data_fim < date.today().isoformat():
        return "vencido"
    return status


# Horas (início, fim) em que cada plano vale. O integral vale o dia todo.
HORARIO_PLANO = {"diurno": (7, 19), "noturno": (19, 7), "integral": (0, 24)}


# Por que o mensalista paga essa entrada como avulso. None quando o contrato
# cobre: ativo, dentro da vigência e no horário do plano.
def motivo_cobranca(
    status: str, plano: str, data_inicio: str, data_fim: str, entrada: datetime
) -> str | None:
    if status != "ativo":
        return f"contrato {status}"

    dia = entrada.date().isoformat()
    if dia < data_inicio:
        return "contrato ainda não começou"
    if dia > data_fim:
        return "contrato vencido"

    inicio, fim = HORARIO_PLANO[plano]
    hora = entrada.hour
    no_horario = (
        inicio <= hora < fim if inicio < fim else hora >= inicio or hora < fim
    )
    return None if no_horario else "entrou fora do horário do plano"


def contrato_cobre(
    status: str, plano: str, data_inicio: str, data_fim: str, entrada: datetime
) -> bool:
    return (
        motivo_cobranca(status, plano, data_inicio, data_fim, entrada) is None
    )


@dataclass
class Mensalista:
    id: int
    nome: str
    cpf: str
    telefone: str | None
    email: str | None
    placa: str
    plano: PlanoMensalista
    valor_mensal: float
    data_inicio: date
    data_fim: date
    dia_vencimento: int
    status: StatusContrato
