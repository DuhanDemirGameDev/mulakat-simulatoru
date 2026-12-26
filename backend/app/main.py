from fastapi import APIRouter, FastAPI

from app.api import health

app = FastAPI(
    title="3D Mülakat Simülatörü API",
    version="0.1.0",
    openapi_url="/api/v1/openapi.json",
    docs_url="/api/v1/docs",
    redoc_url=None,
)

api_v1 = APIRouter(prefix="/api/v1")
api_v1.include_router(health.router)
app.include_router(api_v1)
