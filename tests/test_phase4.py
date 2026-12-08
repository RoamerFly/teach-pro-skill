"""Discover the same offline contract suite shipped to Skill maintainers."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "teach-pro" / "scripts"))
from test_scene_contracts import SceneContracts
