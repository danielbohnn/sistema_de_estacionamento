from fastapi import HTTPException

from services import monthly_customer_service


def get_monthly_customers():
    return monthly_customer_service.get_monthly_customers()


def create_monthly_customer(data: dict):
    try:
        return monthly_customer_service.create_monthly_customer(data)

    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


def update_monthly_customer(customer_id: int, data: dict):
    try:
        return monthly_customer_service.update_monthly_customer(
            customer_id, data
        )

    except KeyError as exc:
        raise HTTPException(status_code=404, detail=exc.args[0]) from exc

    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


def delete_monthly_customer(customer_id: int) -> None:
    try:
        monthly_customer_service.delete_monthly_customer(customer_id)

    except KeyError as exc:
        raise HTTPException(status_code=404, detail=exc.args[0]) from exc
