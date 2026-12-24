from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://runin:runin_dev_pw@localhost:5439/runin"
    redis_url: str = "redis://localhost:6389/0"
    jwt_secret: str = "dev-runin-jwt-secret-change-in-prod"
    cookie_secure: bool = False
    litellm_url: str = "http://litellm:4000"
    agenticos_url: str = "http://host.docker.internal:8000"
    agenticos_public_url: str = "http://127.0.0.1:3000"
    agenticos_api_key: str = ""
    agenticos_admin_email: str = "admin@runin.one"
    agenticos_admin_password: str = ""
    nocobase_url: str = "http://host.docker.internal:13000/main"
    nocobase_public_url: str = "http://127.0.0.1:13000/main"
    runin_nocobase_key: str = ""
    cors_origins: str = "http://localhost:3100,http://127.0.0.1:3100"
    session_hours: int = 12
    s3_endpoint: str = "http://localhost:9000"
    s3_access_key: str = "runinadmin"
    s3_secret_key: str = "runinadmin123"
    s3_bucket: str = "runin-docs"
    openai_api_key: str = ""
    ai_mode: str = "cloud"                  # "cloud" | "local" | "hybrid"
    llm_model_label: str = "gpt-4o-mini"
    local_model_label: str = "qwen2.5:3b (Local Ollama)"
    cloud_model_label: str = "gpt-4o-mini (Cloud + PII Mask)"
    local_llm_url: str = ""                 # e.g. http://ollama:11434
    gpu_llm_url: str = ""                   # e.g. http://host.docker.internal:11435
    gpu_model_label: str = "qwen2.5:7b · RTX 4060 Local GPU"
    llm_timeout_seconds: int = 120
    docling_serve_url: str = ""
    litellm_master_key: str = "sk-runin-dev-litellm"
    mcp_gateway_url: str = "http://mcp-gateway:8200"
    local_embed_model: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    assets_dir: str = "/srv/assets"
    public_base_url: str = "https://runin.one"
    google_oauth_client_id: str = ""
    google_oauth_client_secret: str = ""
    microsoft_oauth_client_id: str = ""
    microsoft_oauth_client_secret: str = ""
    microsoft_oauth_tenant: str = "common"
    telegram_shared_bot_token: str = ""
    telegram_shared_bot_username: str = ""
    telegram_api_id: str = ""
    telegram_api_hash: str = ""


settings = Settings()
