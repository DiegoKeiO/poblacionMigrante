import hashlib
from datetime import timedelta

import pytest

from app.core.config import settings
from app.models import Usuario
from tests.conftest import login, token, token_de_url

EQUIPO = "/api/v1/admin/equipo"
ENLACES = "/api/v1/auth/enlaces"


@pytest.fixture
def escenario(crear_institucion, crear_usuario):
    """Una ONG con su administrador y otra ONG distinta (para pruebas de aislamiento)."""
    uno, dos = crear_institucion("ONG Uno", "O1"), crear_institucion("ONG Dos", "O2")
    crear_usuario(uno, "admin@uno.pe", rol="administrador")
    crear_usuario(dos, "admin@dos.pe", rol="administrador")
    return {"uno": uno, "dos": dos}


def invitar(client, cabeceras, correo="ana@uno.pe", nombre="Ana Pérez"):
    return client.post(f"{EQUIPO}/invitaciones", json={"nombre_completo": nombre, "correo": correo}, headers=cabeceras)


def invitar_y_activar(client, admin, correo="ana@uno.pe", password="Ana12345"):
    url = invitar(client, admin, correo).json()["url"]
    r = client.post(f"{ENLACES}/{token_de_url(url)}", json={"password": password})
    assert r.status_code == 200, r.text
    return r.json()


class TestInvitaciones:
    def test_cp_inv_01_admin_invita_y_obtiene_enlace(self, client, escenario):
        """CP-INV-01: el administrador invita y recibe un enlace del frontend; la cuenta queda pendiente."""
        r = invitar(client, token(client, "admin@uno.pe"))
        assert r.status_code == 201
        datos = r.json()
        assert datos["tipo"] == "invitacion"
        assert datos["miembro"]["estado"] == "pendiente"
        assert datos["url"].startswith(f"{settings.FRONTEND_URL}/activar/")

    def test_cp_inv_02_correo_duplicado(self, client, escenario):
        """CP-INV-02: no se puede invitar dos veces el mismo correo (sin importar mayúsculas)."""
        admin = token(client, "admin@uno.pe")
        invitar(client, admin, "ana@uno.pe")
        assert invitar(client, admin, "ANA@uno.pe").status_code == 409

    def test_cp_inv_03_invitada_no_puede_entrar_antes_de_activar(self, client, escenario):
        """CP-INV-03: una cuenta invitada no puede iniciar sesión hasta definir su contraseña."""
        invitar(client, token(client, "admin@uno.pe"))
        assert login(client, "ana@uno.pe", "cualquier-clave").status_code == 401

    def test_cp_inv_04_consultar_enlace_publico(self, client, escenario):
        """CP-INV-04: el enlace se consulta sin sesión y muestra tipo, nombre, correo e institución."""
        url = invitar(client, token(client, "admin@uno.pe")).json()["url"]
        r = client.get(f"{ENLACES}/{token_de_url(url)}")
        assert r.status_code == 200
        assert r.json() | {"expira": None} == {
            "tipo": "invitacion", "nombre_completo": "Ana Pérez", "correo": "ana@uno.pe",
            "institucion": "ONG Uno", "expira": None,
        }

    def test_cp_inv_05_enlace_inexistente(self, client, escenario):
        """CP-INV-05: un token inventado responde 410 (no válido o vencido)."""
        assert client.get(f"{ENLACES}/token-inventado").status_code == 410

    def test_cp_inv_06_contrasena_demasiado_corta(self, client, escenario):
        """CP-INV-06: la contraseña debe tener al menos 8 caracteres."""
        url = invitar(client, token(client, "admin@uno.pe")).json()["url"]
        assert client.post(f"{ENLACES}/{token_de_url(url)}", json={"password": "123"}).status_code == 422

    def test_cp_inv_07_activar_inicia_sesion(self, client, escenario):
        """CP-INV-07: al activar, la cuenta queda activa con rol trabajador y la sesión se inicia."""
        datos = invitar_y_activar(client, token(client, "admin@uno.pe"))
        assert datos["usuario"]["rol"] == "trabajador"
        assert datos["usuario"]["institucion"]["nombre"] == "ONG Uno"
        assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {datos['access_token']}"}).status_code == 200
        assert login(client, "ana@uno.pe", "Ana12345").status_code == 200

    def test_cp_inv_08_enlace_de_un_solo_uso(self, client, escenario):
        """CP-INV-08: un enlace ya utilizado deja de funcionar."""
        url = invitar(client, token(client, "admin@uno.pe")).json()["url"]
        client.post(f"{ENLACES}/{token_de_url(url)}", json={"password": "Ana12345"})
        assert client.get(f"{ENLACES}/{token_de_url(url)}").status_code == 410
        assert client.post(f"{ENLACES}/{token_de_url(url)}", json={"password": "Otra12345"}).status_code == 410

    def test_cp_inv_09_invitacion_vencida(self, client, db, escenario):
        """CP-INV-09: una invitación que superó su plazo figura como vencida y su enlace no sirve."""
        admin = token(client, "admin@uno.pe")
        r = invitar(client, admin).json()
        u = db.get(Usuario, __import__("uuid").UUID(r["miembro"]["id"]))
        u.token_expiracion = u.token_expiracion - timedelta(hours=settings.HORAS_INVITACION + 1)
        db.commit()
        estados = {m["correo"]: m["estado"] for m in client.get(EQUIPO, headers=admin).json()}
        assert estados["ana@uno.pe"] == "invitacion_vencida"
        assert client.get(f"{ENLACES}/{token_de_url(r['url'])}").status_code == 410

    def test_cp_inv_10_regenerar_invalida_el_enlace_anterior(self, client, escenario):
        """CP-INV-10: generar un nuevo enlace de invitación anula el anterior."""
        admin = token(client, "admin@uno.pe")
        primera = invitar(client, admin).json()
        segunda = client.post(f"{EQUIPO}/{primera['miembro']['id']}/enlace", headers=admin).json()
        assert segunda["tipo"] == "invitacion"
        assert client.get(f"{ENLACES}/{token_de_url(primera['url'])}").status_code == 410
        assert client.get(f"{ENLACES}/{token_de_url(segunda['url'])}").status_code == 200

    def test_cp_inv_11_solo_el_administrador_gestiona_el_equipo(self, client, escenario):
        """CP-INV-11: un trabajador recibe 403 y una petición sin sesión recibe 401."""
        trabajador = {"Authorization": f"Bearer {invitar_y_activar(client, token(client, 'admin@uno.pe'))['access_token']}"}
        assert client.get(EQUIPO, headers=trabajador).status_code == 403
        assert invitar(client, trabajador, "otro@uno.pe").status_code == 403
        assert client.get(EQUIPO).status_code == 401


class TestRestablecimiento:
    def test_cp_res_01_enlace_para_cuenta_activa(self, client, escenario):
        """CP-RES-01: para una cuenta activa, el administrador genera un enlace de restablecimiento."""
        admin = token(client, "admin@uno.pe")
        ana = invitar_y_activar(client, admin)["usuario"]
        r = client.post(f"{EQUIPO}/{ana['id']}/enlace", headers=admin).json()
        assert r["tipo"] == "restablecimiento"
        assert client.get(f"{ENLACES}/{token_de_url(r['url'])}").json()["tipo"] == "restablecimiento"

    def test_cp_res_02_restablecer_cambia_la_contrasena(self, client, escenario):
        """CP-RES-02: tras restablecer, la contraseña anterior deja de servir y la nueva funciona."""
        admin = token(client, "admin@uno.pe")
        ana = invitar_y_activar(client, admin)["usuario"]
        url = client.post(f"{EQUIPO}/{ana['id']}/enlace", headers=admin).json()["url"]
        assert client.post(f"{ENLACES}/{token_de_url(url)}", json={"password": "Nueva12345"}).status_code == 200
        assert login(client, "ana@uno.pe", "Ana12345").status_code == 401
        assert login(client, "ana@uno.pe", "Nueva12345").status_code == 200


class TestEstadoDeCuentas:
    def test_cp_est_01_desactivar_corta_el_acceso_de_inmediato(self, client, escenario):
        """CP-EST-01: al desactivar, el token vigente deja de servir y el login responde 403."""
        admin = token(client, "admin@uno.pe")
        ana = invitar_y_activar(client, admin)
        r = client.patch(f"{EQUIPO}/{ana['usuario']['id']}", json={"activo": False}, headers=admin)
        assert r.json()["estado"] == "desactivado"
        assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {ana['access_token']}"}).status_code == 401
        assert login(client, "ana@uno.pe", "Ana12345").status_code == 403

    def test_cp_est_02_sin_enlaces_para_cuentas_desactivadas(self, client, escenario):
        """CP-EST-02: no se generan enlaces para una cuenta desactivada."""
        admin = token(client, "admin@uno.pe")
        ana_id = invitar_y_activar(client, admin)["usuario"]["id"]
        client.patch(f"{EQUIPO}/{ana_id}", json={"activo": False}, headers=admin)
        assert client.post(f"{EQUIPO}/{ana_id}/enlace", headers=admin).status_code == 409

    def test_cp_est_03_reactivar_devuelve_el_acceso(self, client, escenario):
        """CP-EST-03: una cuenta reactivada vuelve a iniciar sesión con su contraseña."""
        admin = token(client, "admin@uno.pe")
        ana_id = invitar_y_activar(client, admin)["usuario"]["id"]
        client.patch(f"{EQUIPO}/{ana_id}", json={"activo": False}, headers=admin)
        assert client.patch(f"{EQUIPO}/{ana_id}", json={"activo": True}, headers=admin).json()["estado"] == "activo"
        assert login(client, "ana@uno.pe", "Ana12345").status_code == 200

    def test_cp_est_04_no_se_reactiva_una_invitacion(self, client, escenario):
        """CP-EST-04: una invitación pendiente no se puede «reactivar»: debe aceptarse con su enlace."""
        admin = token(client, "admin@uno.pe")
        pendiente = invitar(client, admin).json()["miembro"]["id"]
        assert client.patch(f"{EQUIPO}/{pendiente}", json={"activo": True}, headers=admin).status_code == 409

    def test_cp_est_05_cancelar_invitacion_anula_el_enlace(self, client, escenario):
        """CP-EST-05: cancelar (desactivar) una invitación hace que su enlace deje de funcionar."""
        admin = token(client, "admin@uno.pe")
        r = invitar(client, admin).json()
        client.patch(f"{EQUIPO}/{r['miembro']['id']}", json={"activo": False}, headers=admin)
        assert client.get(f"{ENLACES}/{token_de_url(r['url'])}").status_code == 410


class TestAislamientoYSeguridad:
    def test_cp_ais_01_otra_ong_no_ve_ni_modifica(self, client, escenario):
        """CP-AIS-01: el administrador de otra ONG no ve ni puede modificar al equipo ajeno."""
        ana_id = invitar_y_activar(client, token(client, "admin@uno.pe"))["usuario"]["id"]
        otro = token(client, "admin@dos.pe")
        assert client.get(EQUIPO, headers=otro).json() == []
        assert client.patch(f"{EQUIPO}/{ana_id}", json={"activo": False}, headers=otro).status_code == 404
        assert client.post(f"{EQUIPO}/{ana_id}/enlace", headers=otro).status_code == 404

    def test_cp_seg_01_solo_se_guarda_la_huella_del_token(self, client, db, escenario):
        """CP-SEG-01: en la base de datos se guarda el SHA-256 del token, nunca el token."""
        r = invitar(client, token(client, "admin@uno.pe")).json()
        secreto = token_de_url(r["url"])
        guardado = db.query(Usuario).filter_by(correo="ana@uno.pe").one().token_recuperacion
        assert guardado != secreto
        assert guardado == hashlib.sha256(secreto.encode()).hexdigest()

    def test_cp_seg_02_no_existe_registro_abierto(self, client, escenario):
        """CP-SEG-02: ya no existen el registro público ni la lista pública de instituciones."""
        assert client.post("/api/v1/auth/registro", json={}).status_code in (404, 405)
        assert client.get("/api/v1/auth/instituciones").status_code in (404, 405)