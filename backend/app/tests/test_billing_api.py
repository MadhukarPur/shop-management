import pytest
from app.tests.conftest import make_auth_headers


def _invoice_payload(item_id: int):
    return {
        "type": "SALE",
        "items": [{"item_id": item_id, "qty": "1", "unit_price": "200.00", "discount": "0"}],
        "payments": [{"mode": "CASH", "amount": "210.00"}],
    }


@pytest.mark.asyncio
async def test_create_invoice_unauthenticated(client, test_item, invoice_settings):
    res = await client.post("/api/billing/invoices/", json=_invoice_payload(test_item.id))
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_create_invoice_success(client, admin_staff, test_item, invoice_settings):
    res = await client.post(
        "/api/billing/invoices/",
        json=_invoice_payload(test_item.id),
        headers=make_auth_headers(admin_staff),
    )
    assert res.status_code == 201
    data = res.json()
    assert data["invoice_no"].startswith("INV-")
    assert data["status"] == "PAID"
    assert data["type"] == "SALE"
    assert len(data["items"]) == 1
    assert len(data["payments"]) == 1


@pytest.mark.asyncio
async def test_create_invoice_insufficient_stock(client, admin_staff, test_item, invoice_settings):
    payload = {
        "type": "SALE",
        "items": [{"item_id": test_item.id, "qty": "9999", "unit_price": "200.00", "discount": "0"}],
        "payments": [{"mode": "CASH", "amount": "9999.00"}],
    }
    res = await client.post(
        "/api/billing/invoices/",
        json=payload,
        headers=make_auth_headers(admin_staff),
    )
    assert res.status_code == 409


@pytest.mark.asyncio
async def test_create_estimate_no_stock_check(client, admin_staff, test_item, invoice_settings):
    payload = {
        "type": "ESTIMATE",
        "items": [{"item_id": test_item.id, "qty": "9999", "unit_price": "200.00", "discount": "0"}],
        "payments": [],
    }
    res = await client.post(
        "/api/billing/invoices/",
        json=payload,
        headers=make_auth_headers(admin_staff),
    )
    assert res.status_code == 201
    assert res.json()["type"] == "ESTIMATE"


@pytest.mark.asyncio
async def test_list_invoices(client, admin_staff, test_item, invoice_settings):
    await client.post(
        "/api/billing/invoices/",
        json=_invoice_payload(test_item.id),
        headers=make_auth_headers(admin_staff),
    )
    res = await client.get("/api/billing/invoices/", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
    assert isinstance(res.json(), list)
    assert len(res.json()) >= 1


@pytest.mark.asyncio
async def test_get_invoice_by_id(client, admin_staff, test_item, invoice_settings):
    create_res = await client.post(
        "/api/billing/invoices/",
        json=_invoice_payload(test_item.id),
        headers=make_auth_headers(admin_staff),
    )
    invoice_id = create_res.json()["id"]

    res = await client.get(f"/api/billing/invoices/{invoice_id}", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
    assert res.json()["id"] == invoice_id


@pytest.mark.asyncio
async def test_get_invoice_not_found(client, admin_staff):
    res = await client.get("/api/billing/invoices/99999", headers=make_auth_headers(admin_staff))
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_next_invoice_number(client, admin_staff, invoice_settings):
    res = await client.get("/api/billing/invoices/next-number", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
    assert "next_number" in res.json()
    assert res.json()["next_number"].startswith("INV-")


@pytest.mark.asyncio
async def test_cancel_invoice_as_admin(client, admin_staff, test_item, invoice_settings):
    create_res = await client.post(
        "/api/billing/invoices/",
        json=_invoice_payload(test_item.id),
        headers=make_auth_headers(admin_staff),
    )
    invoice_id = create_res.json()["id"]

    res = await client.post(
        f"/api/billing/invoices/{invoice_id}/cancel",
        headers=make_auth_headers(admin_staff),
    )
    assert res.status_code == 200
    assert res.json()["status"] == "CANCELLED"


@pytest.mark.asyncio
async def test_cancel_invoice_as_cashier_forbidden(client, admin_staff, cashier_staff, test_item, invoice_settings):
    create_res = await client.post(
        "/api/billing/invoices/",
        json=_invoice_payload(test_item.id),
        headers=make_auth_headers(admin_staff),
    )
    invoice_id = create_res.json()["id"]

    res = await client.post(
        f"/api/billing/invoices/{invoice_id}/cancel",
        headers=make_auth_headers(cashier_staff),
    )
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_list_invoices_filter_by_status(client, admin_staff, test_item, invoice_settings):
    await client.post(
        "/api/billing/invoices/",
        json=_invoice_payload(test_item.id),
        headers=make_auth_headers(admin_staff),
    )
    res = await client.get(
        "/api/billing/invoices/?status=PAID",
        headers=make_auth_headers(admin_staff),
    )
    assert res.status_code == 200
    for inv in res.json():
        assert inv["status"] == "PAID"
