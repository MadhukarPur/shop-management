import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import StaticPool

from app.main import app
from app.database import Base, get_db
from app.models.staff import Staff, StaffRole
from app.models.inventory import Item, ItemCategory, ItemUnit, Stock
from app.models.settings import Setting
from app.services.auth_service import get_pin_hash, create_access_token

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"


@pytest_asyncio.fixture
async def engine():
    _engine = create_async_engine(
        TEST_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield _engine
    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await _engine.dispose()


@pytest_asyncio.fixture
async def db_session(engine):
    factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False, autoflush=False)
    async with factory() as session:
        yield session


@pytest_asyncio.fixture
async def admin_staff(db_session):
    staff = Staff(
        username="admin",
        first_name="Admin",
        last_name="User",
        role=StaffRole.ADMIN,
        pin_hash=get_pin_hash("1234"),
        is_active=True,
    )
    db_session.add(staff)
    await db_session.commit()
    await db_session.refresh(staff)
    return staff


@pytest_asyncio.fixture
async def cashier_staff(db_session):
    staff = Staff(
        username="cashier",
        first_name="Cashier",
        last_name="User",
        role=StaffRole.CASHIER,
        pin_hash=get_pin_hash("1234"),
        is_active=True,
    )
    db_session.add(staff)
    await db_session.commit()
    await db_session.refresh(staff)
    return staff


@pytest_asyncio.fixture
async def invoice_settings(db_session):
    db_session.add_all([
        Setting(key="invoice_prefix", value="INV"),
        Setting(key="invoice_next_number", value="1"),
        Setting(key="shop_state", value="Maharashtra"),
        Setting(key="loyalty_rate", value="1"),
        Setting(key="udhaar_due_days", value="30"),
    ])
    await db_session.commit()


@pytest_asyncio.fixture
async def test_item(db_session):
    item = Item(
        sku="TEST-001",
        name="Test Shirt",
        category=ItemCategory.GARMENT,
        unit=ItemUnit.PIECE,
        cost_price=100,
        selling_price=200,
        tax_slab=5,
        is_active=True,
    )
    db_session.add(item)
    await db_session.flush()
    db_session.add(Stock(item_id=item.id, qty_on_hand=50))
    await db_session.commit()
    await db_session.refresh(item)
    return item


@pytest_asyncio.fixture
async def client(db_session):
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


def make_auth_headers(staff):
    token = create_access_token({"sub": str(staff.id)})
    return {"Authorization": f"Bearer {token}"}
