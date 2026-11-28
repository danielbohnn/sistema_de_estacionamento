from dataclasses import dataclass
from enum import Enum


class TipoVaga(Enum):
    PADRAO = "padrao"
    PCD = "pcd"


class StatusVaga(Enum):
    DISPONIVEL = "disponivel"
    OCUPADA = "ocupada"
    RESERVADA = "reservada"
    MANUTENCAO = "manutencao"


# Para qual status cada vaga pode ir.
TRANSICOES = {
    StatusVaga.DISPONIVEL: {
        StatusVaga.OCUPADA,
        StatusVaga.RESERVADA,
        StatusVaga.MANUTENCAO,
    },
    StatusVaga.OCUPADA: {StatusVaga.DISPONIVEL},
    StatusVaga.RESERVADA: {StatusVaga.OCUPADA, StatusVaga.DISPONIVEL},
    StatusVaga.MANUTENCAO: {StatusVaga.DISPONIVEL},
}


@dataclass
class Vaga:
    id: int
    andar: int
    tipo: TipoVaga
    status: StatusVaga
    placa: str | None = None
    ticket: str | None = None  # código do ticket em aberto da placa
    mensalista: dict | None = None  # dados do contrato, se for mensalista

    def alterar_status(self, novo: StatusVaga, placa: str | None) -> None:
        if novo not in TRANSICOES[self.status]:
            raise ValueError(
                f"Vaga {self.status.value} não pode passar para {novo.value}."
            )

        if novo == StatusVaga.OCUPADA:
            if self.status == StatusVaga.RESERVADA and self.placa:
                if placa and placa != self.placa:
                    raise ValueError("Vaga reservada para outra placa.")
                placa = self.placa

            if not placa:
                raise ValueError("Informe a placa do veículo.")

        if novo == StatusVaga.DISPONIVEL or novo == StatusVaga.MANUTENCAO:
            placa = None

        self.status = novo
        self.placa = placa
