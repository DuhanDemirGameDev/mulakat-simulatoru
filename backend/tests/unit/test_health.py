from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.db.session import get_db
from app.main import app


class BrokenSession:
    def execute(self, *_: object) -> None:
        raise OperationalError("SELECT 1", {}, Exception("password=cok-gizli"))


@pytest.fixture
def client_without_db() -> Iterator[TestClient]:
    app.dependency_overrides[get_db] = lambda: BrokenSession()
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.mark.mul("MUL_Sec_06")
def test_health_reports_missing_database_without_leaking(
    client_without_db: TestClient, caplog: pytest.LogCaptureFixture
) -> None:
    response = client_without_db.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "degraded", "database": "unavailable", "test_mode": True}
    assert "cok-gizli" not in response.text
    assert "cok-gizli" not in caplog.text
    assert "OperationalError" in caplog.text
