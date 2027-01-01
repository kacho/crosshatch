"""Adding Crosshatch in Settings: one click, and one switch to start using it at once."""

from __future__ import annotations

from typing import Any

try:
    import probatio as vol
except ImportError:  # before Home Assistant 2026.11
    import voluptuous as vol

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

from .const import DOMAIN, NAME, USE_NOW


class CrosshatchConfigFlow(ConfigFlow, domain=DOMAIN):
    """One click and done."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        """Ask once, then add it."""
        if user_input is None:
            return self.async_show_form(
                step_id="user", data_schema=vol.Schema({vol.Required(USE_NOW, default=True): bool})
            )
        return self.async_create_entry(title=NAME, data={USE_NOW: user_input.get(USE_NOW, True)})
