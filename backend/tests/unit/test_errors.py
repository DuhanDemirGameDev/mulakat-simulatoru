from http import HTTPStatus

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel
from sqlalchemy.exc import OperationalError

from app.core.errors import AppError, register_error_handlers
from app.main import app as real_app


class Login(BaseModel):
    email: str
    password: int


@pytest.fixture
def client() -> TestClient:
    app = FastAPI()
    register_error_handlers(app)

    @app.post("/login")
    def login(_: Login) -> None: ...

    @app.get("/conflict")
    def conflict() -> None:
        raise AppError(HTTPStatus.CONFLICT, "session_closed", "Görüşme sona erdi.")

    @app.get("/auth")
    def auth() -> None:
        raise HTTPException(401, "iç ayrıntı", headers={"WWW-Authenticate": "Cookie"})

    @app.get("/database")
    def database() -> None:
        raise OperationalError("SELECT gizli_sutun", {}, Exception("password=cok-gizli"))

    @app.get("/crash")
    def crash() -> None:
        raise RuntimeError("cok-gizli")

    return TestClient(app, raise_server_exceptions=False)


def test_business_error_keeps_its_code_and_message(client: TestClient) -> None:
    response = client.get("/conflict")
    assert response.status_code == 409
    assert response.json() == {
        "error": {"code": "session_closed", "message": "Görüşme sona erdi.", "fields": []}
    }


@pytest.mark.mul("MUL_Sec_06")
def test_validation_error_names_fields_without_echoing_values(client: TestClient) -> None:
    response = client.post("/login", json={"password": "cok-gizli"})
    assert response.status_code == 422
    assert response.json()["error"]["fields"] == ["body.email", "body.password"]
    assert "cok-gizli" not in response.text


@pytest.mark.mul("MUL_Sec_06")
@pytest.mark.parametrize(
    ("path", "status", "code"),
    [("/database", 503, "database_unavailable"), ("/crash", 500, "internal_error")],
)
def test_internal_details_do_not_leak(
    client: TestClient, path: str, status: int, code: str
) -> None:
    response = client.get(path)
    assert response.status_code == status
    assert response.json()["error"]["code"] == code
    assert "gizli" not in response.text


def test_http_error_keeps_headers(client: TestClient) -> None:
    response = client.get("/auth")
    assert response.json()["error"]["code"] == "unauthenticated"
    assert response.headers["WWW-Authenticate"] == "Cookie"


def test_unknown_path_uses_the_shared_format() -> None:
    response = TestClient(real_app).get("/api/v1/yok")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"
