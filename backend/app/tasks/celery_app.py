from celery import Celery
from app.config import settings

celery_app = Celery(
    "shop",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.REDIS_URL,
    include=["app.tasks.celery_tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    timezone="Asia/Kolkata",
    beat_schedule={
        "daily-sales-summary": {
            "task": "app.tasks.celery_tasks.daily_sales_summary_task",
            "schedule": 86340,  # 23:59 daily approx
        },
        "low-stock-alert": {
            "task": "app.tasks.celery_tasks.low_stock_alert_task",
            "schedule": 28800,  # every 8 hours
        },
        "auto-close-shift": {
            "task": "app.tasks.celery_tasks.auto_close_shift_task",
            "schedule": 86400,  # daily
        },
    },
)
