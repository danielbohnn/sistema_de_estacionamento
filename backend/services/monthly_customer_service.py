import sqlite3
from datetime import date

from database import get_connection
from models.monthly_customer import (
    ContractStatus,
    MonthlyCustomer,
    MonthlyCustomerPlan,
)

COLUMNS = (
    "name, cpf, phone, email, license_plate, plan, monthly_fee, "
    "start_date, end_date, due_day, status"
)


def _to_monthly_customer(row: sqlite3.Row) -> MonthlyCustomer:
    return MonthlyCustomer(
        id=row["id"],
        name=row["name"],
        cpf=row["cpf"],
        phone=row["phone"],
        email=row["email"],
        license_plate=row["license_plate"],
        plan=MonthlyCustomerPlan(row["plan"]),
        monthly_fee=row["monthly_fee"],
        start_date=date.fromisoformat(row["start_date"]),
        end_date=date.fromisoformat(row["end_date"]),
        due_day=row["due_day"],
        status=ContractStatus(row["status"]),
    )


def _to_parameters(data: dict) -> tuple:
    return (
        data["name"],
        data["cpf"],
        data["phone"],
        data["email"],
        data["license_plate"],
        data["plan"].value,
        data["monthly_fee"],
        data["start_date"].isoformat(),
        data["end_date"].isoformat(),
        data["due_day"],
        data["status"].value,
    )


def get_monthly_customers() -> list[MonthlyCustomer]:
    with get_connection() as connection:
        rows = connection.execute(
            "SELECT * FROM monthly_customers ORDER BY name"
        ).fetchall()

    return [_to_monthly_customer(row) for row in rows]


def get_monthly_customer(customer_id: int) -> MonthlyCustomer | None:
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM monthly_customers WHERE id = ?", (customer_id,)
        ).fetchone()

    return _to_monthly_customer(row) if row else None


def create_monthly_customer(data: dict) -> MonthlyCustomer:
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                f"INSERT INTO monthly_customers ({COLUMNS}) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                _to_parameters(data),
            )

    except sqlite3.IntegrityError as exc:
        raise ValueError(
            "CPF or license plate already has a current contract."
        ) from exc

    return get_monthly_customer(cursor.lastrowid)


def update_monthly_customer(customer_id: int, data: dict) -> MonthlyCustomer:
    try:
        with get_connection() as connection:
            cursor = connection.execute(
                "UPDATE monthly_customers SET name = ?, cpf = ?, phone = ?, "
                "email = ?, license_plate = ?, plan = ?, monthly_fee = ?, "
                "start_date = ?, end_date = ?, due_day = ?, status = ? "
                "WHERE id = ?",
                (*_to_parameters(data), customer_id),
            )

    except sqlite3.IntegrityError as exc:
        raise ValueError(
            "CPF or license plate already has a current contract."
        ) from exc

    if cursor.rowcount == 0:
        raise KeyError("Monthly customer not found.")

    return get_monthly_customer(customer_id)


def delete_monthly_customer(customer_id: int) -> None:
    with get_connection() as connection:
        cursor = connection.execute(
            "DELETE FROM monthly_customers WHERE id = ?", (customer_id,)
        )

    if cursor.rowcount == 0:
        raise KeyError("Monthly customer not found.")
