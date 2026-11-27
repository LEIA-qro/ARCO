import pytest
from pydantic import ValidationError

from common.schemas import Subject, VerifyRequest


def test_valid_curp_and_folio():
    VerifyRequest(folio="SEJ-2026-3f9a1c7e5b2d", curp="XXAA050312HQTXXXA1", cuenta_cea="100200300")


@pytest.mark.parametrize("curp", ["xxaa050312hqtxxxa1", "XXAA050312HQTXXXA", "XXAA050312HQT' OR 1=1", ""])
def test_bad_curp_rejected(curp):
    with pytest.raises(ValidationError):
        Subject(curp=curp)


def test_sequential_folio_rejected():
    with pytest.raises(ValidationError):
        VerifyRequest(folio="SEJ-2026-004512", curp="XXAA050312HQTXXXA1")


def test_unknown_field_rejected():
    with pytest.raises(ValidationError):
        Subject(curp="XXAA050312HQTXXXA1", nombre="Juan")
