from dataclasses import dataclass
from datetime import date
from enum import Enum


class PlanoMensalista(Enum):
    DIURNO = "diurno"
    NOTURNO = "noturno"
    INTEGRAL = "integral"


class StatusContrato(Enum):
    ATIVO = "ativo"
    SUSPENSO = "suspenso"
    CANCELADO = "cancelado"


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
