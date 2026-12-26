"""OpenAPI sözleşmesini frontend için dosyaya yazar: uv run python -m app.export_openapi"""

import json

from app.core.config import REPO_ROOT
from app.main import app

TARGET = REPO_ROOT / "frontend" / "openapi.json"


def main() -> None:
    content = json.dumps(app.openapi(), ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    TARGET.write_text(content, encoding="utf-8", newline="\n")
    print(f"Yazıldı: {TARGET.relative_to(REPO_ROOT).as_posix()}")


if __name__ == "__main__":
    main()
