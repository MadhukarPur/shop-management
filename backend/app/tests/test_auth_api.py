import pytest
from app.tests.conftest import make_auth_headers


@pytest.mark.asyncio
async def test_pin_login_success(client, admin_staff):
    res = await client.post("/api/auth/pin-login", json={"username": "admin", "pin": "1234"})
    assert res.status_code == 200
    data = res.json()
    assert "access_token" in data
    assert data["staff"]["username"] == "admin"


@pytest.mark.asyncio
async def test_pin_login_wrong_pin(client, admin_staff):
    res = await client.post("/api/auth/pin-login", json={"username": "admin", "pin": "9999"})
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_pin_login_unknown_user(client):
    res = await client.post("/api/auth/pin-login", json={"username": "ghost", "pin": "1234"})
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_get_me_authenticated(client, admin_staff):
    res = await client.get("/api/auth/me", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
    assert res.json()["username"] == "admin"
    assert res.json()["role"] == "ADMIN"


@pytest.mark.asyncio
async def test_get_me_unauthenticated(client):
    res = await client.get("/api/auth/me")
    assert res.status_code == 403


@pytest.mark.asyncio
async def test_get_me_invalid_token(client):
    res = await client.get("/api/auth/me", headers={"Authorization": "Bearer bad.token.here"})
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_logout(client, admin_staff):
    res = await client.post("/api/auth/logout", headers=make_auth_headers(admin_staff))
    assert res.status_code == 200
