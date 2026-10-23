from dataclasses import dataclass
from enum import Enum
from pydantic import BaseModel

from fastapi import FastAPI, HTTPException

# TODO: Implement ParkingSpaceResponse with Pydantic for validation
class ParkingSpaceStatus(Enum):
    AVAILABLE = "available"
    OCCUPIED = "occupied"
    RESERVED = "reserved"
    MAINTENANCE = "maintenance"


class ParkingSpaceType(Enum):
    STANDARD = "standard"
    ACCESSIBLE = "accessible"


class ReservationRequest(BaseModel):
    vehicle_id: str
    parking_space_id: int


class ParkingSpaceRequest(BaseModel):
    parking_space_id: int
    floor: int = 0
    type: ParkingSpaceType = ParkingSpaceType.STANDARD
    status: ParkingSpaceStatus = ParkingSpaceStatus.AVAILABLE


@dataclass
class ParkingSpace:
    parking_space_id: int
    floor: int = 0
    type: ParkingSpaceType = ParkingSpaceType.STANDARD
    status: ParkingSpaceStatus = ParkingSpaceStatus.AVAILABLE
    vehicle_id: str | None = None

    def occupy(self, vehicle_id: str) -> None:
        if self.status != ParkingSpaceStatus.AVAILABLE:
            raise ValueError("Parking space is not available.")

        self.status = ParkingSpaceStatus.OCCUPIED
        self.vehicle_id = vehicle_id

    def release(self) -> None:
        if self.status != ParkingSpaceStatus.OCCUPIED:
            raise ValueError("Parking space is not occupied.")

        self.status = ParkingSpaceStatus.AVAILABLE
        self.vehicle_id = None

    def reserve(self, vehicle_id: str) -> None:
        if self.status != ParkingSpaceStatus.AVAILABLE:
            raise ValueError("Parking space is not available.")

        self.status = ParkingSpaceStatus.RESERVED
        self.vehicle_id = vehicle_id

    # REVIEW: What about reserved parking spaces? It would depend on the day?
    def mark_for_maintenance(self) -> None:
        if self.status == ParkingSpaceStatus.OCCUPIED:
            raise ValueError("Cannot maintain an occupied parking space.")

        self.status = ParkingSpaceStatus.MAINTENANCE


parking_spaces = {
    1: ParkingSpace(parking_space_id=1, floor=1),
    2: ParkingSpace(
        parking_space_id=2,
        floor=1,
        type=ParkingSpaceType.ACCESSIBLE,
    ),
    3: ParkingSpace(
        parking_space_id=3,
        floor=2,
        status=ParkingSpaceStatus.OCCUPIED,
    ),
}

# This creates the FastAPI application instance. The app object is responsible for registering routes and handling incoming requests.
app = FastAPI()

# This is a Python decorator. It tells FastAPI to associate HTTP GET requests to / with the function defined immediately below it.
# When a matching request arrives, FastAPI executes root() and converts the returned Python dictionary into a JSON response.
@app.get("/")
def status():
    """
    Check the API status.

    :return: A dictionary indicating whether the API is operational.
    :rtype: dict[str, bool]

    **Example request:**

    .. code-block:: http

        GET /

    **Example response:**

    .. code-block:: json

        {
            "status": true
        }
    """
    return {"status": True}


def filter_parking_spaces(
        floor: int | None = None,
        parking_space_type: ParkingSpaceType | None = None,
        status: ParkingSpaceStatus | None = None,
) -> list[ParkingSpace]:
    spaces = list(parking_spaces.values())

    if floor is not None:
        spaces = [space for space in spaces if space.floor == floor]

    if parking_space_type is not None:
        spaces = [space for space in spaces if space.type == parking_space_type]

    if status is not None:
        spaces = [space for space in spaces if space.status == status]

    return spaces


@app.get("/parking_spaces")
def get_parking_spaces(
        floor: int | None = None,
        parking_space_type: int | None = None,
        status: ParkingSpaceStatus | None = None,
):
    """
    Filter parking spaces by floor, type, and status.

    All parameters are optional. When multiple filters are provided,
    only parking spaces matching every specified criterion are returned.
    If no filters are provided, all parking spaces are returned.

    :param floor: Optional floor number.
    :type floor: int, optional
    :param parking_space_type: Optional parking space type.
    :type parking_space_type: ParkingSpaceType, optional
    :param status: Optional parking space status.
    :type status: ParkingSpaceStatus, optional
    :return: A list of parking spaces matching the specified filters.
    :rtype: list[ParkingSpace]
    """
    spaces = filter_parking_spaces(floor, parking_space_type, status)

    return {"parking_spaces": spaces}

@app.get("/parking_spaces/{parking_space_id}")
def get_parking_spaces_filtered(
        parking_space_id: int | None = None,
        floor: int | None = None,
        parking_space_type: int | None = None,
        status: ParkingSpaceStatus | None = None,
):
    """
    Retrieve a parking space by its ID, optionally validating its attributes.

    Retrieves the parking space identified by ``parking_space_id``.
    Optional query parameters allow the client to verify that the space
    matches the specified floor, type, and status.

    :param parking_space_id: Unique identifier of the parking space.
    :type parking_space_id: int
    :param floor: Optional floor number to match against the parking space.
    :type floor: int, optional
    :param parking_space_type: Optional parking space type to match.
    :type parking_space_type: int, optional
    :param status: Optional status to match against the parking space.
    :type status: ParkingSpaceStatus, optional

    :returns: The requested parking space if it exists and matches all
        supplied filters.
    :rtype: ParkingSpace

    :raises HTTPException 404: The parking space does not exist or does
        not match one or more supplied filters.

    **Example requests:**

    .. code-block:: http

        GET /parking_spaces/1
        GET /parking_spaces/1?floor=1
        GET /parking_spaces/1?status=available
        GET /parking_spaces/1?floor=1&status=available

    **Example response:**

    .. code-block:: json

        {
            "id": 1,
            "floor": 1,
            "type": "standard",
            "status": "available",
            "vehicle_id": null
        }
    """
    space = parking_spaces.get(parking_space_id)

    if space is None:
        raise HTTPException(
            status_code = 404,
            detail="Parking space not found",
        )

    if floor is not None and space.floor != floor:
        raise HTTPException(status_code=404, detail="No matching parking space")

    if parking_space_type is not None and space.type != parking_space_type:
        raise HTTPException(status_code=404, detail="No matching parking space")

    if status is not None and space.status != status:
        raise HTTPException(status_code=404, detail="No matching parking space")

    return space
