from sqlalchemy.orm import Session

from app.core.exceptions import AppError
from app.core.security import create_access_token, verify_password
from app.models.usuario import Usuario
from app.repositories import usuario_repo

def autenticar(db: Session, correo: str, password: str) -> tuple[str, Usuario]:
    usuario = usuario_repo.get_by_correo(db, correo)
    if usuario is None or not verify_password(password, usuario.password_hash):
        raise AppError(401, "Correo o contraseña incorrectos.")
    if not usuario.activo:
        raise AppError(403, "La cuenta está desactivada. Comuníquese con el administrador de su institución.")

    token = create_access_token(str(usuario.id), usuario.rol)
    return token, usuario