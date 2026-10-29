from dataclasses import dataclass
from enum import Enum


class ParkingSpaceStatus(Enum):
    AVAILABLE = "available"
    OCCUPIED = "occupied"
    RESERVED = "reserved"
    MAINTENANCE = "maintenance"


class ParkingSpaceType(Enum):
    STANDARD = "standard"
    ACCESSIBLE = "accessible"


@dataclass
class ParkingSpace:
    id: int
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

    def mark_for_maintenance(self) -> None:
        if self.status == ParkingSpaceStatus.OCCUPIED:
            raise ValueError("Cannot maintain an occupied parking space.")

        self.status = ParkingSpaceStatus.MAINTENANCE
