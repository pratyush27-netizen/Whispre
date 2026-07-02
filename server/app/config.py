import os

from pydantic_settings import BaseSettings

_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_DEFAULT_DB_PATH = os.path.join(_BASE_DIR, "db", "mydiary.db")


class Settings(BaseSettings):
    database_url: str = f"sqlite+aiosqlite:///{_DEFAULT_DB_PATH}"
    jwt_secret: str = "change-this-to-a-random-secret"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 10080
    whisper_model: str = "tiny"
    gemini_api_key: str = ""
    pinecone_api_key: str = ""
    pinecone_index_name: str = "mydiary"
    debug_search: bool = False

    model_config = {"env_file": ".env", "extra": "ignore"}


# Runtime overrides (toggled via API, survive until restart)
_runtime_overrides: dict[str, bool] = {}


def get_runtime_flag(name: str, default: bool = False) -> bool:
    return _runtime_overrides.get(name, default)


def set_runtime_flag(name: str, value: bool) -> None:
    _runtime_overrides[name] = value


settings = Settings()
