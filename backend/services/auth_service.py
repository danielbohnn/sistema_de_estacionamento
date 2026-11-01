import hashlib
import hmac
import secrets

from database import get_connection
from models.user import User, UserRole

# Demonstration users (same as the login screen).
DEFAULT_USERS = [
    ("admin", "Administrador", "admin123", UserRole.ADMIN),
    ("operador", "Operador de Caixa", "operador123", UserRole.OPERATOR),
]

# Logged sessions: token -> username.
sessions: dict[str, str] = {}


def hash_password(password: str, salt: str | None = None) -> str:
    """Return ``salt$digest`` using PBKDF2-SHA256."""
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt), 100_000
    ).hex()
    return f"{salt}${digest}"


def verify_password(password: str, password_hash: str) -> bool:
    salt, digest = password_hash.split("$")
    candidate = hash_password(password, salt).split("$")[1]
    return hmac.compare_digest(candidate, digest)


def create_default_users() -> None:
    with get_connection() as connection:
        for username, name, password, role in DEFAULT_USERS:
            connection.execute(
                "INSERT OR IGNORE INTO users VALUES (?, ?, ?, ?)",
                (username, name, hash_password(password), role.value),
            )


def get_user(username: str) -> User | None:
    with get_connection() as connection:
        row = connection.execute(
            "SELECT * FROM users WHERE username = ?", (username,)
        ).fetchone()

    if row is None:
        return None

    return User(
        username=row["username"],
        name=row["name"],
        password_hash=row["password_hash"],
        role=UserRole(row["role"]),
    )


def login(username: str, password: str) -> tuple[str, User]:
    user = get_user(username.strip().lower())

    if user is None or not verify_password(password, user.password_hash):
        raise ValueError("Invalid username or password.")

    token = secrets.token_urlsafe(32)
    sessions[token] = user.username

    return token, user


def logout(token: str) -> None:
    sessions.pop(token, None)


def get_user_by_token(token: str) -> User | None:
    username = sessions.get(token)

    if username is None:
        return None

    return get_user(username)
