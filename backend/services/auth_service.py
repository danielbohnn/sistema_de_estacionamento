import hashlib
import hmac
import secrets

from database import abrir_conexao
from models.user import PerfilUsuario, Usuario

# Usuários de demonstração (os mesmos da tela de login).
USUARIOS_PADRAO = [
    ("admin", "Administrador", "admin123", PerfilUsuario.ADMIN),
    ("operador", "Operador de Caixa", "operador123", PerfilUsuario.OPERADOR),
]

# Sessões abertas: token -> usuário.
sessoes: dict[str, str] = {}


def gerar_hash_senha(senha: str, sal: str | None = None) -> str:
    """Retorna ``sal$hash`` usando PBKDF2-SHA256."""
    sal = sal or secrets.token_hex(16)
    resumo = hashlib.pbkdf2_hmac(
        "sha256", senha.encode(), bytes.fromhex(sal), 100_000
    ).hex()
    return f"{sal}${resumo}"


def verificar_senha(senha: str, senha_hash: str) -> bool:
    sal, resumo = senha_hash.split("$")
    candidato = gerar_hash_senha(senha, sal).split("$")[1]
    return hmac.compare_digest(candidato, resumo)


def criar_usuarios_padrao() -> None:
    with abrir_conexao() as conexao:
        for usuario, nome, senha, perfil in USUARIOS_PADRAO:
            conexao.execute(
                "INSERT OR IGNORE INTO usuarios VALUES (?, ?, ?, ?)",
                (usuario, nome, gerar_hash_senha(senha), perfil.value),
            )


def buscar_usuario(usuario: str) -> Usuario | None:
    with abrir_conexao() as conexao:
        linha = conexao.execute(
            "SELECT * FROM usuarios WHERE usuario = ?", (usuario,)
        ).fetchone()

    if linha is None:
        return None

    return Usuario(
        usuario=linha["usuario"],
        nome=linha["nome"],
        senha_hash=linha["senha_hash"],
        perfil=PerfilUsuario(linha["perfil"]),
    )


def login(usuario: str, senha: str) -> tuple[str, Usuario]:
    encontrado = buscar_usuario(usuario.strip().lower())

    if encontrado is None or not verificar_senha(senha, encontrado.senha_hash):
        raise ValueError("Usuário ou senha inválidos.")

    token = secrets.token_urlsafe(32)
    sessoes[token] = encontrado.usuario

    return token, encontrado


def logout(token: str) -> None:
    sessoes.pop(token, None)


def buscar_usuario_por_token(token: str) -> Usuario | None:
    usuario = sessoes.get(token)

    if usuario is None:
        return None

    return buscar_usuario(usuario)
