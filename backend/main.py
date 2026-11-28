from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from banco import iniciar_banco
from routes import (
    autenticacao,
    descontos,
    estrutura,
    mensalistas,
    pagamentos,
    patio,
    portal,
    relatorios,
    tarifas,
    vagas,
)
from services.autenticacao import criar_usuarios_padrao
from services.vagas import criar_vagas_padrao

iniciar_banco()
criar_usuarios_padrao()
criar_vagas_padrao()

app = FastAPI(
    title="API do Sistema de Gerenciamento de Estacionamento",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

for modulo in (
    autenticacao,
    mensalistas,
    vagas,
    estrutura,
    tarifas,
    patio,
    descontos,
    pagamentos,
    relatorios,
    portal,
):
    app.include_router(modulo.router)

# Documentação do Sphinx, quando já foi gerada.
pasta_documentacao = Path(__file__).parent / "docs" / "build"
if pasta_documentacao.is_dir():
    app.mount(
        "/documentacao",
        StaticFiles(directory=pasta_documentacao, html=True),
        name="documentacao",
    )
