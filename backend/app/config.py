from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    DATABASE_URL: str

    # Security
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    # OpenAI
    OPENAI_API_KEY: str

    # Meta WhatsApp Cloud API
    META_GRAPH_API_VERSION: str = "v27.0"
    META_APP_SECRET: str = ""
    META_WEBHOOK_VERIFY_TOKEN: str = ""
    META_FOLLOWUP_TEMPLATE_NAME: str = "coachflow_followup"
    META_FOLLOWUP_TEMPLATE_LANGUAGE: str = "en"

    # Razorpay
    RAZORPAY_KEY_ID: str
    RAZORPAY_KEY_SECRET: str
    RAZORPAY_PLAN_ID: str
    RAZORPAY_WEBHOOK_SECRET: str

    # App
    FRONTEND_URL: str = "http://localhost:3000"
    TRIAL_DAYS: int = 30

@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
