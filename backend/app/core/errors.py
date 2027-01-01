"""Bütün uç noktaların ortak hata biçimi.

Yanıtlar ve loglar istek gövdesini, SQL metnini veya bağlantı adresini içermez (MUL_Sec_06).
"""

import logging
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.exc import OperationalError
from starlette.exceptions import HTTPException

logger = logging.getLogger(__name__)


class ErrorDetail(BaseModel):
    code: str
    message: str
    fields: list[str] = []


class ErrorResponse(BaseModel):
    error: ErrorDetail


class AppError(Exception):
    """İş kuralı hatası; iletisi kullanıcıya gösterilir."""

    def __init__(self, status: HTTPStatus, code: str, message: str) -> None:
        super().__init__(code)
        self.status = status
        self.code = code
        self.message = message


HTTP_ERRORS = {
    401: ("unauthenticated", "Bu işlem için giriş yapın."),
    403: ("forbidden", "Bu işlem için yetkiniz yok."),
    404: ("not_found", "İstenen kayıt bulunamadı."),
    405: ("method_not_allowed", "Bu işlem desteklenmiyor."),
}


def _response(
    status: int,
    code: str,
    message: str,
    fields: list[str] | None = None,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    body = ErrorResponse(error=ErrorDetail(code=code, message=message, fields=fields or []))
    return JSONResponse(body.model_dump(), status_code=status, headers=headers)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        return _response(exc.status, exc.code, exc.message)

    @app.exception_handler(HTTPException)
    def handle_http_error(_: Request, exc: HTTPException) -> JSONResponse:
        code, message = HTTP_ERRORS.get(exc.status_code, ("http_error", "İstek tamamlanamadı."))
        return _response(
            exc.status_code, code, message, headers=dict(exc.headers) if exc.headers else None
        )

    @app.exception_handler(RequestValidationError)
    def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Yalnız alan adları döner; gönderilen değer parola veya kişisel veri olabilir.
        fields = sorted({".".join(str(part) for part in error["loc"]) for error in exc.errors()})
        return _response(422, "validation_error", "Gönderilen bilgileri denetleyin.", fields)

    @app.exception_handler(OperationalError)
    def handle_database_error(_: Request, exc: OperationalError) -> JSONResponse:
        logger.error("db_unavailable type=%s", type(exc).__name__)
        return _response(
            503, "database_unavailable", "Veriler şu anda kaydedilemiyor veya okunamıyor."
        )

    @app.exception_handler(Exception)
    def handle_unexpected_error(_: Request, exc: Exception) -> JSONResponse:
        logger.error("unexpected_error type=%s", type(exc).__name__)
        return _response(500, "internal_error", "Beklenmeyen bir hata oluştu.")
