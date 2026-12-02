from fastapi import APIRouter

from app.api.v1 import admin, auth, health, historial, perfiles, predicciones, verificacion, equipo

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(admin.router)
api_router.include_router(equipo.router)
api_router.include_router(perfiles.router)
api_router.include_router(predicciones.router)
api_router.include_router(historial.router)
api_router.include_router(verificacion.router)