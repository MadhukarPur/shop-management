from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, field_validator
from app.models.staff import StaffRole


class StaffBase(BaseModel):
    username: str
    email: Optional[str] = None
    first_name: str
    last_name: str = ""
    role: StaffRole = StaffRole.CASHIER


class StaffCreate(StaffBase):
    pin: str
    password: Optional[str] = None

    @field_validator("pin")
    @classmethod
    def pin_must_be_4_digits(cls, v):
        if not v.isdigit() or len(v) != 4:
            raise ValueError("PIN must be exactly 4 digits")
        return v


class StaffUpdate(BaseModel):
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[StaffRole] = None
    is_active: Optional[bool] = None


class StaffOut(BaseModel):
    id: int
    username: str
    email: Optional[str]
    first_name: str
    last_name: str
    role: StaffRole
    is_active: bool
    is_superuser: bool
    last_login: Optional[datetime]
    date_joined: Optional[datetime]

    model_config = {"from_attributes": True}


class PINLoginRequest(BaseModel):
    username: str
    pin: str


class TokenLoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    staff: StaffOut


class OpenShiftRequest(BaseModel):
    opening_cash: float = 0.0


class CloseShiftRequest(BaseModel):
    closing_cash: float


class ShiftSessionOut(BaseModel):
    id: int
    staff_id: int
    login_at: datetime
    logout_at: Optional[datetime]
    opening_cash: float
    closing_cash: Optional[float]

    model_config = {"from_attributes": True}


class ResetPINRequest(BaseModel):
    pin: str

    @field_validator("pin")
    @classmethod
    def pin_must_be_4_digits(cls, v):
        if not v.isdigit() or len(v) != 4:
            raise ValueError("PIN must be exactly 4 digits")
        return v
