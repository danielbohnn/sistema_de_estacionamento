from pathlib import Path

from fastapi.staticfiles import StaticFiles

DOCS_DIRECTORY = Path(__file__).resolve().parents[1] / "docs" / "build"

documentation = StaticFiles(
    directory=DOCS_DIRECTORY,
    html=True,
)

from fastapi import FastAPI

from routes.parking_space_routes import router as parking_space_router
from routes.docs import documentation

app = FastAPI(
    title="Parking Lot Management API",
    description="API for managing parking spaces and reservations.",
    version="0.1.0",
)

app.include_router(parking_space_router)

app.mount(
    "/documentation",
    documentation,
    name="sphinx-documentation",
)
