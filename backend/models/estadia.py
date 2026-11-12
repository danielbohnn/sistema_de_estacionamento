from dataclasses import dataclass
from enum import Enum


class StatusTicket(Enum):
    EMITIDO = "emitido"
    PAGO = "pago"
    SAIDA_LIBERADA = "saida_liberada"


@dataclass
class Ticket:
    id: int
    registro_id: int
    codigo_barras: str
    horario_emissao: str
    status: StatusTicket
    horario_pagamento: str | None
    operador_pagamento: str | None
    horario_liberacao: str | None


@dataclass
class Estadia:
    id: int
    placa: str
    horario_entrada: str
    horario_saida: str | None
    usuario_operador: str
    tarifa_id: int | None
    valor_devido: float | None
    minutos: int | None
    horas_adicionais: int | None
    ticket: Ticket
