"""Static accessibility checks for interactive controls in the HTML template."""

from html.parser import HTMLParser
from pathlib import Path
import unittest

TEMPLATE = (Path(__file__).parents[1] / "api" / "template.html").read_text(encoding="utf-8")


class _Collector(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.by_id: dict[str, tuple[str, dict[str, str | None]]] = {}
        self.label_for: set[str] = set()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attributes = dict(attrs)
        element_id = attributes.get("id")
        if element_id:
            self.by_id[element_id] = (tag, attributes)
        if tag == "label" and attributes.get("for"):
            self.label_for.add(attributes["for"] or "")


def _collect() -> _Collector:
    collector = _Collector()
    collector.feed(TEMPLATE)
    return collector


class TemplateAccessibilityTests(unittest.TestCase):
    def test_status_region_is_announced(self) -> None:
        _, attributes = _collect().by_id["status"]
        self.assertEqual(attributes.get("role"), "status")
        self.assertEqual(attributes.get("aria-live"), "polite")

    def test_clear_params_is_a_keyboard_button(self) -> None:
        tag, attributes = _collect().by_id["clearParamsBtn"]
        self.assertEqual(tag, "button")
        self.assertEqual(attributes.get("type"), "button")

    def test_disclosure_buttons_expose_expanded_state(self) -> None:
        collector = _collect()
        for button_id in (
            "customizationToggle",
            "toggleBlessingBtn",
            "toggleMemorialBtn",
            "toggleAdvancedBtn",
            "dateDropdownTrigger",
        ):
            with self.subTest(button_id=button_id):
                _, attributes = collector.by_id[button_id]
                self.assertEqual(attributes.get("aria-expanded"), "false")
                self.assertIn(attributes.get("aria-controls"), collector.by_id)

    def test_mode_buttons_expose_pressed_state(self) -> None:
        collector = _collect()
        self.assertEqual(collector.by_id["shabbatModeBtn"][1].get("aria-pressed"), "true")
        self.assertEqual(collector.by_id["omerModeBtn"][1].get("aria-pressed"), "false")

    def test_form_fields_have_accessible_names(self) -> None:
        collector = _collect()
        for field_id in ("weeksAhead", "overrideMainTitle", "overrideSubtitle"):
            with self.subTest(field_id=field_id):
                self.assertIn(field_id, collector.label_for)
        self.assertTrue(collector.by_id["dateSearchInput"][1].get("aria-label"))

    def test_date_options_are_rendered_as_buttons(self) -> None:
        self.assertIn('<button type="button" class="date-dropdown-item', TEMPLATE)
        self.assertNotIn('<div class="date-dropdown-item', TEMPLATE)


if __name__ == "__main__":
    unittest.main()
