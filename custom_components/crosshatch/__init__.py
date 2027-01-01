"""Crosshatch: a pure black and white theme for Home Assistant.

A theme file can only hold colours and sizes. This small integration adds the theme
and the script that draws the hatching, so that one download is enough.
"""

from __future__ import annotations

from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url, remove_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.storage import Store
from homeassistant.loader import async_get_integration
from homeassistant.util.yaml import load_yaml_dict

from .const import BEFORE, DOMAIN, NAME, USE_NOW

THEMES = "frontend_themes"
DEFAULTS = ("frontend_default_theme", "frontend_default_dark_theme")
UPDATED = "themes_updated"
FOLDER = Path(__file__).parent


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Add the theme and the script."""
    theme = (await hass.async_add_executor_job(load_yaml_dict, FOLDER / "theme.yaml"))[NAME]

    url = f"/{DOMAIN}/crosshatch.js"
    if DOMAIN not in hass.data:  # a path can be registered only once per start
        await hass.http.async_register_static_paths(
            [StaticPathConfig(url, str(FOLDER / "crosshatch.js"), True)]
        )
        hass.data[DOMAIN] = {}
    version = (await async_get_integration(hass, DOMAIN)).version
    script = f"{url}?v={version}"
    add_extra_js_url(hass, script)

    # Home Assistant forgets a default theme that it doesn't know yet while it starts
    try:
        saved = await Store(hass, 1, "frontend_theme").async_load() or {}
    except (HomeAssistantError, NotImplementedError):  # its file has changed: do without it
        saved = {}
    chosen = hass.data[DOMAIN] or {key: saved.get(key) for key in DEFAULTS}
    hass.data[DOMAIN] = chosen

    @callback
    def put_back(event: Event | None = None) -> None:
        """Add the theme again after Home Assistant has reloaded its theme files."""
        if hass.data[THEMES].get(NAME) == theme:
            chosen.update({key: hass.data.get(key) for key in DEFAULTS})
            return
        hass.data[THEMES] = {**hass.data[THEMES], NAME: theme}
        for key in DEFAULTS:
            if chosen.get(key) == NAME:
                hass.data[key] = NAME
        hass.bus.async_fire(UPDATED)

    put_back()
    entry.async_on_unload(hass.bus.async_listen(UPDATED, put_back))
    if entry.data.get(USE_NOW):  # only the first time; after that the choice is the person's
        before = {key: hass.data.get(key) for key in DEFAULTS if hass.data.get(key) != NAME}
        hass.config_entries.async_update_entry(entry, data={BEFORE: before})
        await hass.services.async_call("frontend", "set_theme", {"name": NAME, "name_dark": NAME})
    entry.async_on_unload(lambda: remove_extra_js_url(hass, script))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Take the theme away again. Who used it gets the default theme from before, or Home Assistant's own look."""
    hass.data[DOMAIN] = {key: hass.data.get(key) for key in DEFAULTS}  # for when this is only a reload
    hass.data[THEMES] = {k: v for k, v in hass.data[THEMES].items() if k != NAME}
    for key, fallback in zip(DEFAULTS, ("default", None), strict=True):
        if hass.data.get(key) == NAME:
            before = entry.data.get(BEFORE, {}).get(key)
            hass.data[key] = before if before in hass.data[THEMES] or before == "default" else fallback

    @callback
    def tell(*_: object) -> None:
        hass.bus.async_fire(UPDATED)

    hass.loop.call_soon(tell)  # after the listener above is gone
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Deleted for good: save the theme from before as the default, and remember nothing."""
    if NAME in hass.data.get(DOMAIN, {}).values():
        light, dark = (hass.data.get(key) or "none" for key in DEFAULTS)
        await hass.services.async_call("frontend", "set_theme", {"name": light, "name_dark": dark})
    hass.data[DOMAIN] = {}
