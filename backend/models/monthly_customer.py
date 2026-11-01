from dataclasses import dataclass
from datetime import date
from enum import Enum


class MonthlyCustomerPlan(Enum):
    DAYTIME = "daytime"
    NIGHTTIME = "nighttime"
    FULL_TIME = "full_time"


class ContractStatus(Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    CANCELLED = "cancelled"


@dataclass
class MonthlyCustomer:
    id: int
    name: str
    cpf: str
    phone: str | None
    email: str | None
    license_plate: str
    plan: MonthlyCustomerPlan
    monthly_fee: float
    start_date: date
    end_date: date
    due_day: int
    status: ContractStatus
