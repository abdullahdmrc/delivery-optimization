
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.routes import router
from config import settings


app = FastAPI(
    title="İzmir Kargo Rotalama API",
    description="Tabu Search ile optimize edilmiş kargo teslimat rotaları.",
    version="1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)


@app.get("/")
def root():
    return {
        "service": "izmir-cargo-routing",
        "docs": "/docs",
        "health": "/health",
        "optimize": "POST /optimize",
    }
