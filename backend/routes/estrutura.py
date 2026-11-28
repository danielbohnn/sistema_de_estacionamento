from fastapi import APIRouter
from pydantic import BaseModel, Field

from controllers import estrutura as controlador
from controllers.autenticacao import UsuarioAdmin
from models.vaga import StatusVaga, TipoVaga

router = APIRouter(tags=["RF11 - Gerenciar Estrutura Física do Pátio"])


class Andar(BaseModel):
    andar: int = Field(ge=1, le=20)
    vagas: int = Field(ge=0, le=200)


class RequisicaoEstrutura(BaseModel):
    andares: list[Andar] = Field(min_length=1)


class RequisicaoEmMassa(BaseModel):
    ids: list[int] = Field(min_length=1)
    tipo: TipoVaga | None = None
    status: StatusVaga | None = None


@router.put("/estrutura")
def salvar_estrutura(requisicao: RequisicaoEstrutura, usuario: UsuarioAdmin):
    andares = {item.andar: item.vagas for item in requisicao.andares}
    controlador.salvar_estrutura(andares)
    return {"andares": andares}


@router.patch("/estrutura/vagas")
def alterar_em_massa(requisicao: RequisicaoEmMassa, usuario: UsuarioAdmin):
    controlador.alterar_em_massa(
        requisicao.ids, requisicao.tipo, requisicao.status
    )
    return {"alteradas": len(set(requisicao.ids))}
