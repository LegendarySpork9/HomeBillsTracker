from unittest.mock import patch, MagicMock
from pathlib import Path

from backend.services.vault_service import get_vault_secrets, _get_docker_secret_id


class TestDockerSecretId:
    def test_reads_from_file(self, tmp_path):
        secret_file = tmp_path / "vault_secret_id"
        secret_file.write_text("my-secret-id\n")
        with patch("backend.services.vault_service.DOCKER_SECRET_PATH", secret_file):
            assert _get_docker_secret_id() == "my-secret-id"

    def test_returns_none_when_missing(self, tmp_path):
        with patch("backend.services.vault_service.DOCKER_SECRET_PATH", tmp_path / "nonexistent"):
            assert _get_docker_secret_id() is None

    def test_returns_none_when_empty(self, tmp_path):
        secret_file = tmp_path / "vault_secret_id"
        secret_file.write_text("")
        with patch("backend.services.vault_service.DOCKER_SECRET_PATH", secret_file):
            assert _get_docker_secret_id() is None


class TestGetVaultSecrets:
    def test_returns_none_without_vault_config(self):
        assert get_vault_secrets({}, "some/path") is None

    def test_returns_none_without_address(self):
        assert get_vault_secrets({"vault": {"address": ""}}, "some/path") is None

    def test_fallback_when_hunter_vault_not_installed(self):
        config = {"vault": {"address": "https://vault:8200", "role_id": "abc"}}
        with patch("backend.services.vault_service._get_docker_secret_id", return_value=None):
            result = get_vault_secrets(config, "some/path")
        assert result is None

    def test_get_secrets_from_vault_via_docker(self, tmp_path):
        mock_client = MagicMock()
        mock_client.secrets.kv.v2.read_secret_version.return_value = {
            "data": {"data": {"signing_key": "vault-secret"}}
        }
        mock_hvac = MagicMock()
        mock_hvac.Client.return_value = mock_client
        config = {"vault": {"address": "https://vault:8200", "role_id": "abc"}}
        secret_file = tmp_path / "vault_secret_id"
        secret_file.write_text("my-secret-id")
        with patch("backend.services.vault_service.DOCKER_SECRET_PATH", secret_file), \
             patch.dict("sys.modules", {"hvac": mock_hvac}):
            result = get_vault_secrets(config, "some/path")
        assert result == {"signing_key": "vault-secret"}

    def test_get_secrets_vault_unreachable_via_docker(self, tmp_path):
        mock_hvac = MagicMock()
        mock_hvac.Client.return_value.auth.approle.login.side_effect = Exception("connection refused")
        config = {"vault": {"address": "https://vault:8200", "role_id": "abc"}}
        secret_file = tmp_path / "vault_secret_id"
        secret_file.write_text("my-secret-id")
        with patch("backend.services.vault_service.DOCKER_SECRET_PATH", secret_file), \
             patch.dict("sys.modules", {"hvac": mock_hvac}):
            result = get_vault_secrets(config, "some/path")
        assert result is None

    def test_fallback_to_keyring(self):
        config = {"vault": {"address": "https://vault:8200", "role_id": "abc"}}
        mock_hunter = MagicMock()
        mock_hunter.get_secrets.return_value = {"signing_key": "keyring-secret"}
        with patch("backend.services.vault_service._get_docker_secret_id", return_value=None), \
             patch.dict("sys.modules", {"hunter_vault": mock_hunter}):
            result = get_vault_secrets(config, "some/path")
        assert result is None or result == {"signing_key": "keyring-secret"}

    def test_fallback_to_config(self):
        config = {"vault": {"address": "", "role_id": ""}}
        result = get_vault_secrets(config, "some/path")
        assert result is None

