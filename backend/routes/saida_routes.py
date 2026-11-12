from fastapi import APIRouter

from controllers import patio_controller
from controllers.auth_controller import UsuarioAtual
from routes.entrada_routes import RequisicaoCodigo

router = APIRouter(tags=["RF06 - Registrar Saída de Veículo"])


@router.post("/saidas")
def registrar_saida(requisicao: RequisicaoCodigo, usuario: UsuarioAtual):
    return patio_controller.registrar_saida(requisicao.codigo_barras)
