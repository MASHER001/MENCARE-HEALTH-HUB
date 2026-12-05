from urllib.parse import urlparse

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "MenCare Health Hub"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = "development"
    LOG_LEVEL: str = "INFO"
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ]
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    ADMIN_ROLE_CLAIM_NAMES: list[str] = ["admin", "administrator"]
    SUPABASE_PUBLIC_MEDIA_BUCKET: str = "mencare-public-media"
    MAX_MEDIA_UPLOAD_BYTES: int = 10485760
    AI_PROVIDER_NAME: str = "OpenAI"
    AI_API_KEY: str = ""
    AI_BASE_URL: str = "https://api.openai.com/v1"
    AI_MODEL: str = ""
    AI_PRIVACY_URL: str = "https://openai.com/policies/privacy-policy"
    AI_REQUEST_TIMEOUT_SECONDS: int = 25
    AI_MAX_COMPLETION_TOKENS: int = 700
    MAX_KNOWLEDGE_UPLOAD_BYTES: int = 1048576

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @field_validator("AI_PRIVACY_URL")
    @classmethod
    def require_https_privacy_url(cls, value: str) -> str:
        parsed = urlparse(value)
        if parsed.scheme != "https" or not parsed.netloc:
            raise ValueError("AI_PRIVACY_URL must be an HTTPS URL.")
        return value

    @model_validator(mode="after")
    def require_production_configuration(self):
        if self.ENVIRONMENT.strip().lower() != "production":
            return self

        required = (
            "SUPABASE_URL",
            "SUPABASE_ANON_KEY",
            "SUPABASE_SERVICE_ROLE_KEY",
        )
        if any(
            not getattr(self, name)
            or getattr(self, name).strip().lower().startswith(("replace-", "your-"))
            for name in required
        ):
            raise ValueError(
                "Production requires SUPABASE_URL, SUPABASE_ANON_KEY, and "
                "SUPABASE_SERVICE_ROLE_KEY to be configured."
            )

        supabase_url = urlparse(self.SUPABASE_URL)
        if supabase_url.scheme != "https" or not supabase_url.netloc:
            raise ValueError("Production SUPABASE_URL must use HTTPS.")

        if not self.CORS_ORIGINS:
            raise ValueError("Production requires at least one CORS_ORIGINS entry.")
        for origin in self.CORS_ORIGINS:
            parsed = urlparse(origin)
            if (
                origin == "*"
                or parsed.scheme != "https"
                or not parsed.netloc
                or parsed.path
                or parsed.query
                or parsed.fragment
                or parsed.hostname in {"localhost", "127.0.0.1", "::1"}
            ):
                raise ValueError(
                    "Production CORS_ORIGINS must contain only exact HTTPS origins."
                )
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return self.CORS_ORIGINS


settings = Settings()
