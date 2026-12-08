"""Fast, dependency-free checks for the generated promo compositions."""
import re
import json
import hashlib
import unittest
from pathlib import Path

ROOT = Path(__file__).parent


class PromoContract(unittest.TestCase):
    def test_delivery_dimensions_and_duration(self):
        for name, width, height, duration in (
            ("desktop", 1920, 1080, 44),
            ("mobile", 1080, 1920, 30),
        ):
            html = (ROOT / name / "index.html").read_text()
            for key, value in (("width", width), ("height", height), ("duration", duration)):
                self.assertIn(f'data-{key}="{value}"', html)
            self.assertIn('data-fps="30"', html)

    def test_flat_brand_and_assets(self):
        forbidden = re.compile(
            r"(?:box|text)-shadow\s*:|drop-shadow\s*\(|"
            r"(?:linear|radial|conic)-gradient\s*\(|"
            r"<(?:linear|radial)Gradient|(?:shadow|bg-gradient)-"
        )
        for name in ("desktop", "mobile"):
            html = (ROOT / name / "index.html").read_text()
            self.assertIsNone(forbidden.search(html))
            for value in ("oklch(0.62 0.14 45)", "DM Sans", "Space Mono"):
                self.assertIn(value, html)
            for asset in re.findall(r'(?:src|url)=?[\(\'"]+([^\'")]+)', html):
                if asset.startswith("assets/"):
                    self.assertTrue((ROOT / name / asset).is_file(), asset)

    def test_story_and_timeline_contract(self):
        for name in ("desktop", "mobile"):
            html = (ROOT / name / "index.html").read_text()
            for copy in ("[pause]", "[sigh]", "[whisper]", "story-editor", "Image & Video",
                         "Credits Remaining", "picturaai.sbs", "Create</span> <span>with</span> <span>Pictura.",
                         "voice_card_narrator_nigerian.jpg",
                         "voice_card_podcast_nigerian.jpg"):
                self.assertIn(copy, html)
            self.assertIn("paused:true", html)
            self.assertIn("window.__timelines={pictura:tl}", html)
            self.assertNotIn("Math.random", html)
            self.assertNotIn("repeat:-1", html)
            self.assertNotIn("<iframe", html)

    def test_exact_captures_and_continuous_motion_gate(self):
        for name, width in (("desktop", 1440), ("mobile", 393)):
            html = (ROOT / name / "index.html").read_text()
            for screen in ("tts", "create-voice", "image-video", "audiobooks",
                           "story-editor", "billing", "loader"):
                self.assertIn(f'{screen}-{width}.png', html)
            self.assertIn(f'home-{"full-" if name == "mobile" else ""}{width}.png', html)
            self.assertIn('"maxStaticSec": 1.2',
                          (ROOT / name / "index.motion.json").read_text())
            self.assertIn('data-timeline-role="music"', html)

    def test_refreshed_create_voice_details(self):
        for name in ("desktop", "mobile"):
            html = (ROOT / name / "index.html").read_text()
            self.assertIn("voice-drafts.png", html)
            self.assertIn("CREATE+.75", html)

    def test_font_licenses_are_retained(self):
        for font in ("DM-Sans", "Space-Mono"):
            text = (ROOT / "licenses" / f"{font}-OFL.txt").read_text()
            self.assertIn("SIL OPEN FONT LICENSE", text)

    def test_final_more_flyout(self):
        html = (ROOT / "desktop" / "index.html").read_text()
        for asset in ("history-1440.png", "more-panel.png"):
            self.assertIn(asset, html)
        self.assertIn("35.05", html)
        self.assertIn("clipPath:'inset(0 100% 0 0)'", html)

    def test_desktop_intro_clearance_proof(self):
        proof = json.loads((ROOT / "title-clearance.json").read_text())
        self.assertGreaterEqual(proof["minimumGapPx"], 64)
        self.assertEqual(proof["sampleCount"], 120)
        self.assertEqual(proof["compositionSha256"], hashlib.sha256(
            (ROOT / "desktop" / "index.html").read_bytes()).hexdigest())


if __name__ == "__main__":
    unittest.main()
