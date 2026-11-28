from datetime import date

from fastapi import APIRouter

from controllers import relatorios as controlador
from controllers.autenticacao import UsuarioAdmin

router = APIRouter(tags=["RF09 - Gerar Relatórios"])


@router.get("/relatorios")
def gerar_relatorio(inicio: date, fim: date, usuario: UsuarioAdmin):
    return controlador.gerar(inicio, fim)
