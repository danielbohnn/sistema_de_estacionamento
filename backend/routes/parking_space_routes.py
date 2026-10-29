from fastapi import APIRouter
from pydantic import BaseModel

from models.parking_space import ParkingSpaceStatus, ParkingSpaceType
from controllers import parking_space_controller


router = APIRouter()


class ReservationRequest(BaseModel):
    parking_space_id: int
    vehicle_id: str


@router.get("/parking_spaces")
def get_parking_spaces(
    floor: int | None = None,
    parking_space_type: ParkingSpaceType | None = None,
    status: ParkingSpaceStatus | None = None,
):
    return {
        "parking_spaces": parking_space_controller.get_parking_spaces(
            floor,
            parking_space_type,
            status,
        )
    }


@router.get("/parking_spaces/{parking_space_id}")
def get_parking_space(parking_space_id: int):
    return parking_space_controller.get_parking_space(parking_space_id)


@router.post("/reserve")
def post_reserve(request: ReservationRequest):
    space = parking_space_controller.reserve_parking_space(
        request.parking_space_id, request.vehicle_id
    )

    return {
        "parking_space_id": space.id,
        "vehicle_id": space.vehicle_id,
        "status": space.status.value,
    }
