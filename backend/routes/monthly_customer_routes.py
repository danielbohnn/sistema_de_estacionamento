from datetime import date

from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import monthly_customer_controller
from controllers.auth_controller import AdminUser, CurrentUser
from models.monthly_customer import ContractStatus, MonthlyCustomerPlan

router = APIRouter(tags=["RF03 - Gerenciar Mensalistas"])


class MonthlyCustomerRequest(BaseModel):
    name: str = Field(min_length=3)
    cpf: str
    phone: str | None = None
    email: str | None = None
    license_plate: str
    plan: MonthlyCustomerPlan
    monthly_fee: float = Field(gt=0)
    start_date: date
    end_date: date
    due_day: int = Field(ge=1, le=28)
    status: ContractStatus = ContractStatus.ACTIVE


@router.get("/monthly_customers")
def get_monthly_customers(current_user: CurrentUser):
    return {
        "monthly_customers": monthly_customer_controller.get_monthly_customers()
    }


@router.post("/monthly_customers", status_code=201)
def post_monthly_customer(
    request: MonthlyCustomerRequest, current_user: AdminUser
):
    return monthly_customer_controller.create_monthly_customer(
        request.model_dump()
    )


@router.put("/monthly_customers/{customer_id}")
def put_monthly_customer(
    customer_id: int, request: MonthlyCustomerRequest, current_user: AdminUser
):
    return monthly_customer_controller.update_monthly_customer(
        customer_id, request.model_dump()
    )


@router.delete("/monthly_customers/{customer_id}", status_code=204)
def delete_monthly_customer(customer_id: int, current_user: AdminUser):
    monthly_customer_controller.delete_monthly_customer(customer_id)
