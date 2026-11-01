from dataclasses import dataclass
from enum import Enum


class PerfilUsuario(Enum):
    ADMIN = "admin"
    OPERADOR = "operador"


@dataclass
class Usuario:
    usuario: str
    nome: str
    senha_hash: str
    perfil: PerfilUsuario
