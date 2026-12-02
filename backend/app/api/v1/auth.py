from fastapi import APIRouter, Depends
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.deps import get_current_user, get_db
from app.models.usuario import Usuario
from app.schemas.auth import DefinirPasswordIn, EnlaceInfoOut, TokenOut, UsuarioOut
from app.services import auth_service, enlace_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenOut)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    token, usuario = auth_service.autenticar(db, form.username, form.password)
    return TokenOut(access_token=token, usuario=usuario)


@router.get("/me", response_model=UsuarioOut)
def me(usuario: Usuario = Depends(get_current_user)):
    return usuario


@router.get("/enlaces/{token}", response_model=EnlaceInfoOut)
def consultar_enlace(token: str, db: Session = Depends(get_db)):
    return enlace_service.consultar(db, token)


@router.post("/enlaces/{token}", response_model=TokenOut)
def usar_enlace(token: str, datos: DefinirPasswordIn, db: Session = Depends(get_db)):
    access_token, usuario = enlace_service.usar(db, token, datos.password)
    return TokenOut(access_token=access_token, usuario=usuario)