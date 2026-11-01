import sqlite3
from contextlib import contextmanager
from pathlib import Path

CAMINHO_BANCO = Path(__file__).resolve().parent / "database.db"
CAMINHO_ESQUEMA = Path(__file__).resolve().parent / "schema.sql"


@contextmanager
def abrir_conexao():
    """Abre uma conexão, confirma em caso de sucesso e sempre a fecha."""
    conexao = sqlite3.connect(CAMINHO_BANCO)
    conexao.row_factory = sqlite3.Row
    conexao.execute("PRAGMA foreign_keys = ON")

    try:
        yield conexao
        conexao.commit()

    except Exception:
        conexao.rollback()
        raise

    finally:
        conexao.close()


def iniciar_banco() -> None:
    with abrir_conexao() as conexao:
        conexao.executescript(CAMINHO_ESQUEMA.read_text(encoding="utf-8"))
