from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # App
    app_name: str = "VenturePilot AI API"
    app_version: str = "0.1.0"
    debug: bool = False
    log_level: str = "info"

    # Database
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/venturepilot"
    database_url_sync: str = "postgresql://postgres:postgres@localhost:5432/venturepilot"

    # Supabase
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""

    # Auth
    jwt_secret: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24  # 24 hours

    # AI Providers
    anthropic_api_key: Optional[str] = None
    openai_api_key: Optional[str] = None
    google_ai_api_key: Optional[str] = None
    nvidia_api_key: Optional[str] = None

    # LiveKit
    livekit_url: str = ""
    livekit_api_key: str = ""
    livekit_api_secret: str = ""

    # Langfuse
    langfuse_secret_key: Optional[str] = None
    langfuse_public_key: Optional[str] = None
    langfuse_host: str = "https://cloud.langfuse.com"

    # Mem0
    mem0_api_key: Optional[str] = None

    # Storage
    storage_bucket_documents: str = "venturepilot-documents"
    storage_bucket_deliverables: str = "venturepilot-deliverables"

    # Workers
    worker_concurrency: int = 4

    # Limits
    max_upload_size_mb: int = 50
    max_tool_calls_per_task: int = 25
    max_delegation_depth: int = 3
    max_task_duration_seconds: int = 3600

    class Config:
        env_file = ".env"
        case_sensitive = False


settings = Settings()
