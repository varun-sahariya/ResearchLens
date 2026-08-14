from pydantic_settings import BaseSettings
from pydantic import Field
from typing import List
import os
from dotenv import load_dotenv

# Load env file if it exists
load_dotenv()

class Settings(BaseSettings):
    GEMINI_API_KEY: str = Field(default="", validation_alias="GEMINI_API_KEY")
    STORAGE_DIR: str = Field(default="storage", validation_alias="STORAGE_DIR")
    CORS_ORIGINS: List[str] = Field(default=["*"], validation_alias="CORS_ORIGINS")
    EMBEDDING_MODEL: str = "models/gemini-embedding-001"
    CHAT_MODEL: str = "gemini-3.6-flash"
    CHUNK_SIZE: int = 1000
    CHUNK_OVERLAP: int = 200

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        extra = "ignore"

# Resolve absolute path for storage directory relative to backend root
settings = Settings()
# Ensure settings storage dir is absolute
backend_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
settings.STORAGE_DIR = os.path.join(backend_root, settings.STORAGE_DIR)
os.makedirs(settings.STORAGE_DIR, exist_ok=True)
