import pytest

from app.core.catalogos import aplica_homologacion, aplica_titulo


@pytest.mark.parametrize("nivel", ["8.0", "10.0", "11.0", 8, "10"])
def test_cp_for_01_titulo_se_pregunta(nivel):
    assert aplica_titulo(nivel) is True


@pytest.mark.parametrize("nivel", ["1.0", "4.0", "6.0", "7.0", "9.0", "99.0"])
def test_cp_for_02_titulo_no_se_pregunta(nivel):
    assert aplica_titulo(nivel) is False


@pytest.mark.parametrize("titulo, esperado", [("1", True), ("2", False), ("No Especificado", False)])
def test_cp_for_03_homologacion_solo_con_titulo(titulo, esperado):
    assert aplica_homologacion(titulo) is esperado