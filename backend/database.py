import sqlite3
from contextlib import contextmanager
from pathlib import Path

DATABASE_PATH = Path(__file__).resolve().parent / "database.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    username      TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('admin', 'operator'))
);

CREATE TABLE IF NOT EXISTS monthly_customers (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    cpf           TEXT NOT NULL,
    phone         TEXT,
    email         TEXT,
    license_plate TEXT NOT NULL,
    plan          TEXT NOT NULL
                  CHECK (plan IN ('daytime', 'nighttime', 'full_time')),
    monthly_fee   REAL NOT NULL CHECK (monthly_fee > 0),
    start_date    TEXT NOT NULL,
    end_date      TEXT NOT NULL,
    due_day       INTEGER NOT NULL CHECK (due_day BETWEEN 1 AND 28),
    status        TEXT NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active', 'suspended', 'cancelled'))
);

-- A cancelled contract releases its CPF and license plate.
CREATE UNIQUE INDEX IF NOT EXISTS unique_current_cpf
    ON monthly_customers (cpf) WHERE status <> 'cancelled';

CREATE UNIQUE INDEX IF NOT EXISTS unique_current_license_plate
    ON monthly_customers (license_plate) WHERE status <> 'cancelled';
"""


@contextmanager
def get_connection():
    """Open a connection, commit on success and always close it."""
    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    try:
        yield connection
        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()


def init_database() -> None:
    with get_connection() as connection:
        connection.executescript(SCHEMA)
