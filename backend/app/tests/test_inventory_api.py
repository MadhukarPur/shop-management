import pytest
from app.tests.conftest import make_auth_headers


def _item_payload(sku="SKU-X01"):
    return {
        "sku": sku,
        "name": "Cotton Saree",
        "category": "GARMENT",
        "unit": "PIECE",
        "cost_price": "250.00",
        "selling_price": "500.00",
        "tax_slab": 5,
        "reorder_level": 10,
    }


@pytest.mark.asyncio
async def test_list_items_unauthenticated(client):
    res = await client.get("/api/inventory/items/")
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_list_items_empty(client, admin_staff):
    res = await client.get("/api/inventory/items/", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
    assert res.json() == []


@pytest.mark.asyncio
async def test_create_item(client, admin_staff):
    res = await client.post(
        "/api/inventory/items/",
        json=_item_payload(),
        headers=make_auth_headers(admin_staff),
    )
    assert res.status_code == 201
    data = res.json()
    assert data["sku"] == "SKU-X01"
    assert data["name"] == "Cotton Saree"
    assert data["is_active"] is True


@pytest.mark.asyncio
async def test_create_item_duplicate_sku(client, admin_staff):
    await client.post("/api/inventory/items/", json=_item_payload(), headers=make_auth_headers(admin_staff))
    res = await client.post("/api/inventory/items/", json=_item_payload(), headers=make_auth_headers(admin_staff))
    assert res.status_code in (400, 409, 422)


@pytest.mark.asyncio
async def test_get_item(client, admin_staff):
    create_res = await client.post(
        "/api/inventory/items/",
        json=_item_payload("SKU-Y02"),
        headers=make_auth_headers(admin_staff),
    )
    item_id = create_res.json()["id"]

    res = await client.get(f"/api/inventory/items/{item_id}", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
    assert res.json()["id"] == item_id


@pytest.mark.asyncio
async def test_get_item_not_found(client, admin_staff):
    res = await client.get("/api/inventory/items/99999", headers=make_auth_headers(admin_staff))
    assert res.status_code == 404


@pytest.mark.asyncio
async def test_list_items_after_create(client, admin_staff):
    await client.post("/api/inventory/items/", json=_item_payload("SKU-Z01"), headers=make_auth_headers(admin_staff))
    await client.post("/api/inventory/items/", json=_item_payload("SKU-Z02"), headers=make_auth_headers(admin_staff))

    res = await client.get("/api/inventory/items/", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
    assert len(res.json()) == 2


@pytest.mark.asyncio
async def test_update_item(client, admin_staff):
    create_res = await client.post(
        "/api/inventory/items/",
        json=_item_payload("SKU-U01"),
        headers=make_auth_headers(admin_staff),
    )
    item_id = create_res.json()["id"]

    res = await client.put(
        f"/api/inventory/items/{item_id}",
        json={"name": "Updated Name", "selling_price": "600.00"},
        headers=make_auth_headers(admin_staff),
    )
    assert res.status_code == 200
    assert res.json()["name"] == "Updated Name"


@pytest.mark.asyncio
async def test_cashier_cannot_create_item(client, cashier_staff):
    res = await client.post(
        "/api/inventory/items/",
        json=_item_payload("SKU-C01"),
        headers=make_auth_headers(cashier_staff),
    )
    assert res.status_code == 403
