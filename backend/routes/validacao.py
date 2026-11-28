import re
from typing import Annotated

from pydantic import AfterValidator

# Formato antigo (ABC1234) e Mercosul (ABC1D23).
PADRAO_PLACA = re.compile(r"^[A-Z]{3}\d[A-Z0-9]\d{2}$")


def normalizar_placa(placa: str) -> str:
    limpa = re.sub(r"[\s-]", "", placa).upper()

    if not PADRAO_PLACA.match(limpa):
        raise ValueError("Use o formato ABC1234 ou ABC1D23.")

    return limpa


Placa = Annotated[str, AfterValidator(normalizar_placa)]
