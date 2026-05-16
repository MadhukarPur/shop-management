from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str = "postgresql+asyncpg://shopuser:shoppass@localhost:5432/shopdb"
    SECRET_KEY: str = "dev-secret-key-change-in-production-32chars"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480
    REDIS_URL: str = "redis://localhost:6379/0"
    CELERY_BROKER_URL: str = "redis://localhost:6379/1"
    MEDIA_DIR: str = "./media"
    SHOP_STATE: str = "Maharashtra"
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_WHATSAPP_FROM: str = ""
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""

    CELERY_BEAT_SCHEDULE: dict = {
        "daily-sales-summary": {
            "task": "app.tasks.celery_tasks.daily_sales_summary_task",
            "schedule": "0 23 * * *",
        },
        "low-stock-alert": {
            "task": "app.tasks.celery_tasks.low_stock_alert_task",
            "schedule": "0 8 * * *",
        },
        "auto-close-shift": {
            "task": "app.tasks.celery_tasks.auto_close_shift_task",
            "schedule": "0 0 * * *",
        },
    }


settings = Settings()
