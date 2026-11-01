from dataclasses import dataclass
from enum import Enum


class UserRole(Enum):
    ADMIN = "admin"
    OPERATOR = "operator"


@dataclass
class User:
    username: str
    name: str
    password_hash: str
    role: UserRole
