from models.parking_space import (
    ParkingSpace,
    ParkingSpaceStatus,
    ParkingSpaceType
)

parking_spaces = {
    1: ParkingSpace(id=1, floor=1),
    2: ParkingSpace(
        id=2,
        floor=1,
        type=ParkingSpaceType.ACCESSIBLE,
    ),
    3: ParkingSpace(
        id=3,
        floor=2,
        status=ParkingSpaceStatus.OCCUPIED,
    ),
}

def get_parking_spaces(
    floor: int | None = None,
    parking_space_type: ParkingSpaceType | None = None,
    status: ParkingSpaceStatus | None = None,
) -> list[ParkingSpace]:
    spaces = list(parking_spaces.values())

    if floor is not None:
        spaces = [space for space in spaces if space.floor == floor]

    if parking_space_type is not None:
        spaces = [
            space for space in spaces
            if space.type == parking_space_type
        ]

    if status is not None:
        spaces = [
            space for space in spaces
            if space.status == status
        ]

    return spaces


def get_parking_space(parking_space_id: int) -> ParkingSpace | None:
    return parking_spaces.get(parking_space_id)


def reserve_parking_space(
    parking_space_id: int,
    vehicle_id: str,
) -> ParkingSpace:
    space = parking_spaces.get(parking_space_id)

    if space is None:
        raise KeyError("Parking space not found.")

    space.reserve(vehicle_id)

    return space
