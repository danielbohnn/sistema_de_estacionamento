from fastapi.middleware.cors import CORSMiddleware

# Routes the frontend calls from another origin (RF01 and RF03).
CORS_PATH_PREFIXES = ("/login", "/logout", "/monthly_customers")


class ScopedCORSMiddleware:
    """Apply CORS only to the given path prefixes."""

    def __init__(self, app, path_prefixes: tuple[str, ...], **cors_options):
        self.app = app
        self.cors = CORSMiddleware(app, **cors_options)
        self.path_prefixes = path_prefixes

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http" and scope["path"].startswith(
            self.path_prefixes
        ):
            await self.cors(scope, receive, send)
        else:
            await self.app(scope, receive, send)
