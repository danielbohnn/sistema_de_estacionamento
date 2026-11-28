from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import pagamentos as controlador
from controllers.autenticacao import UsuarioAtual

router = APIRouter(tags=["RF07 - Processar Pagamento"])


class Cartao(BaseModel):
    numero: str = Field(pattern=r"^\d{13,19}$")
    validade: str = Field(pattern=r"^\d{2}/\d{2}$")
    cvv: str = Field(pattern=r"^\d{3,4}$")


class RequisicaoPagamento(BaseModel):
    codigo_barras: str = Field(min_length=1)
    forma: Literal["cartao", "pix", "isento"]
    codigo_desconto: str | None = None
    cartao: Cartao | None = None


@router.post("/pagamentos", status_code=201)
def pagar(requisicao: RequisicaoPagamento, usuario: UsuarioAtual):
    cartao = requisicao.cartao.model_dump() if requisicao.cartao else None
    return controlador.pagar(
        requisicao.codigo_barras,
        requisicao.forma,
        usuario.usuario,
        requisicao.codigo_desconto or None,
        cartao,
    )


@router.post("/pagamentos/{pagamento_id}/confirmar-pix")
def confirmar_pix(pagamento_id: int, usuario: UsuarioAtual):
    return controlador.confirmar_pix(pagamento_id)
