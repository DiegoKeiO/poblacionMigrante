import uuid
from datetime import timedelta

import pytest

from app.core.config import settings
from app.services import exportacion_service
from app.services import verificacion as V

URL = "/api/v1/verificar"
CAMPOS_PUBLICOS = {"valido", "fecha", "resultado", "codigo_perfil", "version_modelo", "institucion",
                   "hay_evaluacion_posterior"}


@pytest.fixture
def informe(crear_institucion, crear_usuario, crear_prediccion):
    """Una predicción emitida y su código de verificación, tal como se imprime en el PDF."""
    ong = crear_institucion("Encuentros SJS", "SJS")
    trabajador = crear_usuario(ong, "valeria@sjs.pe")
    p = crear_prediccion(trabajador)
    return {"pred": p, "trabajador": trabajador, "codigo": V.generar_codigo(p.id, p.fecha_prediccion, p.clase_predicha)}


def test_cp_ver_01_qr_valido(client, informe):
    """CP-VER-01: el enlace del QR (id + código) confirma la autenticidad y muestra el resultado."""
    r = client.get(f"{URL}/{informe['pred'].id}", params={"codigo": informe["codigo"]})
    assert r.status_code == 200
    datos = r.json()
    assert datos["valido"] is True
    assert datos["resultado"] == "Empleo informal"
    assert datos["codigo_perfil"] == "MIG-C60813EE"
    assert datos["institucion"] == "Encuentros SJS"
    assert datos["hay_evaluacion_posterior"] is False


def test_cp_ver_02_no_revela_datos_personales(client, informe):
    """CP-VER-02: la respuesta contiene solo campos no personales (sin edad, sexo, nacionalidad, etc.)."""
    datos = client.get(f"{URL}/{informe['pred'].id}", params={"codigo": informe["codigo"]}).json()
    assert set(datos) <= CAMPOS_PUBLICOS


@pytest.mark.parametrize("codigo_falso", ["AAAA-BBBB-CCCC", "1234", ""])
def test_cp_ver_03_codigo_alterado(client, informe, codigo_falso):
    """CP-VER-03: un código alterado, incompleto o vacío no verifica."""
    r = client.get(f"{URL}/{informe['pred'].id}", params={"codigo": codigo_falso})
    assert r.json() == {"valido": False}


def test_cp_ver_04_prediccion_inexistente(client, informe):
    """CP-VER-04: un id de predicción que no existe no verifica."""
    assert client.get(f"{URL}/{uuid.uuid4()}", params={"codigo": informe["codigo"]}).json() == {"valido": False}


@pytest.mark.parametrize("perfil, transformar", [
    ("MIG-C60813EE", lambda c: c),
    ("mig-c60813ee", lambda c: c.lower()),
    ("  MIG-C60813EE ", lambda c: c.replace("-", "")),
    ("MIG-C60813EE", lambda c: c.replace("-", " ")),
])
def test_cp_ver_05_verificacion_manual_tolerante(client, informe, perfil, transformar):
    """CP-VER-05: la verificación manual acepta el código con o sin guiones y en minúsculas."""
    r = client.get(URL, params={"perfil": perfil, "codigo": transformar(informe["codigo"])})
    assert r.json()["valido"] is True


def test_cp_ver_06_manual_con_perfil_equivocado(client, informe):
    assert client.get(URL, params={"perfil": "MIG-00000000", "codigo": informe["codigo"]}).json() == {"valido": False}


def test_cp_ver_07_detecta_evaluacion_posterior(client, informe, crear_prediccion):
    p = informe["pred"]
    crear_prediccion(informe["trabajador"], fecha=p.fecha_prediccion + timedelta(days=2), clase="Empleado_Formal")
    datos = client.get(f"{URL}/{p.id}", params={"codigo": informe["codigo"]}).json()
    assert datos["valido"] is True and datos["hay_evaluacion_posterior"] is True


def test_cp_ver_08_firma_con_clave_de_verificacion(informe, monkeypatch):
    p = informe["pred"]
    con_secret_key = V.generar_codigo(p.id, p.fecha_prediccion, p.clase_predicha)
    monkeypatch.setattr(settings, "VERIFICACION_KEY", "otra-clave")
    con_clave_propia = V.generar_codigo(p.id, p.fecha_prediccion, p.clase_predicha)
    assert con_clave_propia != con_secret_key
    monkeypatch.setattr(settings, "SECRET_KEY", "secret-key-nueva")
    assert V.generar_codigo(p.id, p.fecha_prediccion, p.clase_predicha) == con_clave_propia


def test_cp_ver_09_el_qr_del_pdf_apunta_al_frontend(db, informe, monkeypatch):
    capturado = {}

    def pdf_falso(pred, snapshot, codigo, url):
        capturado.update(codigo=codigo, url=url)
        return b"%PDF-falso"

    monkeypatch.setattr(exportacion_service, "construir_pdf", pdf_falso)
    p = informe["pred"]
    _, nombre = exportacion_service.generar_pdf(db, informe["trabajador"], p.id)
    assert nombre == "informe_MIG-C60813EE.pdf"
    assert capturado["codigo"] == informe["codigo"]
    assert capturado["url"] == f"{settings.FRONTEND_URL}/verificar/{p.id}?codigo={informe['codigo']}"