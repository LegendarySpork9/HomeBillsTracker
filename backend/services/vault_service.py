# Load libraries
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

DOCKER_SECRET_PATH = Path("/run/secrets/vault_secret_id")


# Reads the Vault Secret ID from Docker secrets
def _get_docker_secret_id() -> str | None:
    if DOCKER_SECRET_PATH.exists():
        secret_id = DOCKER_SECRET_PATH.read_text().strip()

        if secret_id:
            return secret_id

    return None


# Retrieves secrets from Vault via Docker secret or hunter_vault
def get_vault_secrets(config: dict, secret_path: str) -> dict | None:
    vault_config = config.get("vault")

    if not vault_config or not vault_config.get("address"):
        return None

    docker_secret_id = _get_docker_secret_id()

    if docker_secret_id:
        try:
            import hvac

            client = hvac.Client(
                url=vault_config["address"],
                verify=vault_config.get("ca_cert", True),
            )
            client.auth.approle.login(
                role_id=vault_config["role_id"],
                secret_id=docker_secret_id,
            )
            response = client.secrets.kv.v2.read_secret_version(path=secret_path)

            return response["data"]["data"]

        except Exception:
            logger.warning("Vault unreachable via Docker secret. Falling back.", exc_info=True)
            return None

    try:
        from hunter_vault import get_secrets

        return get_secrets(config, secret_path)

    except ImportError:
        logger.info("hunter_vault not installed. Skipping Vault integration.")

        return None

    except Exception:
        logger.warning("Vault unreachable via hunter_vault. Falling back.", exc_info=True)
        return None
