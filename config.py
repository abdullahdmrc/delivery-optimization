from __future__ import annotations
import os
from dataclasses import dataclass

try:
    from dotenv import load_dotenv
    load_dotenv()  
except ImportError:
    pass 


@dataclass
class Settings:
    google_api_key: str = os.getenv("GOOGLE_MAPS_API_KEY", "")
    cors_origins: list = None        
    use_google_default: bool = os.getenv("USE_GOOGLE", "false").lower() == "true"

    def __post_init__(self):
        if self.cors_origins is None:
            
            origins_env = os.getenv("CORS_ORIGINS", "*")
            self.cors_origins = ["*"] if origins_env == "*" else origins_env.split(",")


settings = Settings()
