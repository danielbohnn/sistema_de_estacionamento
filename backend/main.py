from fastapi import FastAPI

from database import iniciar_banco
from routes.auth_routes import router as rotas_autenticacao
from routes.cors import PREFIXOS_CORS, MiddlewareCORSRestrito
from routes.docs import documentation
from routes.entrada_routes import router as rotas_entradas
from routes.monthly_customer_routes import router as rotas_mensalistas
from routes.parking_space_routes import router as parking_space_router
from routes.saida_routes import router as rotas_saidas
from routes.tarifa_routes import router as rotas_tarifas
from services.auth_service import criar_usuarios_padrao

iniciar_banco()
criar_usuarios_padrao()

app = FastAPI(
    title="Parking Lot Management API",
    description="API for managing parking spaces and reservations.",
    version="0.1.0",
)

app.add_middleware(
    MiddlewareCORSRestrito,
    prefixos=PREFIXOS_CORS,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(rotas_autenticacao)
app.include_router(rotas_mensalistas)
app.include_router(parking_space_router)
app.include_router(rotas_tarifas)
app.include_router(rotas_entradas)
app.include_router(rotas_saidas)

app.mount(
    "/documentation",
    documentation,
    name="sphinx-documentation",
)
