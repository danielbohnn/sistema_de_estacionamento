from fastapi import FastAPI

from database import init_database
from routes.auth_routes import router as auth_router
from routes.cors import CORS_PATH_PREFIXES, ScopedCORSMiddleware
from routes.monthly_customer_routes import router as monthly_customer_router
from routes.parking_space_routes import router as parking_space_router
from routes.docs import documentation
from services.auth_service import create_default_users

init_database()
create_default_users()

app = FastAPI(
    title="Parking Lot Management API",
    description="API for managing parking spaces and reservations.",
    version="0.1.0",
)

app.add_middleware(
    ScopedCORSMiddleware,
    path_prefixes=CORS_PATH_PREFIXES,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(monthly_customer_router)
app.include_router(parking_space_router)

app.mount(
    "/documentation",
    documentation,
    name="sphinx-documentation",
)
