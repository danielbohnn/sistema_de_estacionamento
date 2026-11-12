from fastapi.middleware.cors import CORSMiddleware

# Rotas que o frontend chama de outra origem.
PREFIXOS_CORS = (
    "/login",
    "/logout",
    "/mensalistas",
    "/tarifas",
    "/entradas",
    "/saidas",
    "/tickets",
    "/catraca",
)


class MiddlewareCORSRestrito:
    """Aplica o CORS apenas às rotas com os prefixos informados."""

    def __init__(self, app, prefixos: tuple[str, ...], **opcoes_cors):
        self.app = app
        self.cors = CORSMiddleware(app, **opcoes_cors)
        self.prefixos = prefixos

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http" and scope["path"].startswith(self.prefixos):
            await self.cors(scope, receive, send)
        else:
            await self.app(scope, receive, send)
