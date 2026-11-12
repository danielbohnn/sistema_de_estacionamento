from dataclasses import dataclass


@dataclass
class Tarifa:
    id: int
    nome: str
    valor_primeira_hora: float
    valor_hora_adicional: float
    ativa: bool
