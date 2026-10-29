from pathlib import Path

from fastapi.staticfiles import StaticFiles

DOCS_DIRECTORY = Path(__file__).resolve().parents[1] / "docs" / "build"

documentation = StaticFiles(
    directory=DOCS_DIRECTORY,
    html=True,
)

