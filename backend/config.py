# Load libraries
import json
import os
from pathlib import Path
from functools import lru_cache

from backend.services.vault_service import get_vault_secrets


# Loads the config.json file from disk
def _load_config_file() -> dict:
    config_path = Path(os.environ.get("CONFIG_PATH", "config.json"))

    if config_path.exists():
        with open(config_path) as f:
            return json.load(f)

    return {}


# Gets the JWT signing key from Vault, env, or config fallback
@lru_cache
def get_jwt_signing_key() -> str:
    config = _load_config_file()

    vault_secrets = get_vault_secrets(config, "home-bills-tracker/jwt")

    if vault_secrets and vault_secrets.get("signing_key"):
        return vault_secrets["signing_key"]

    env_key = os.environ.get("JWT_SIGNING_KEY")

    if env_key:
        return env_key

    return config.get("jwt", {}).get("signing_key", "CHANGE-ME-in-production-use-vault-instead")


# Gets the full application config
@lru_cache
def get_config() -> dict:
    return _load_config_file()

