from fastapi import HTTPException

from models.parking_space import ParkingSpaceStatus, ParkingSpaceType
from services import parking_space_service


def get_parking_spaces(
    floor: int | None = None,
    parking_space_type: ParkingSpaceType | None = None,
    status: ParkingSpaceStatus | None = None,
):
    return parking_space_service.get_parking_spaces(
        floor, parking_space_type, status
    )


def get_parking_space(parking_space_id: int):
    space = parking_space_service.get_parking_space(parking_space_id)

    if space is None:
        raise HTTPException(status_code=404, detail="Parking space not found.")

    return space


def reserve_parking_space(parking_space_id: int, vehicle_id: str):
    try:
        return parking_space_service.reserve_parking_space(
            parking_space_id, vehicle_id
        )

    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
