"""Point repository fixtures at the checkout or an explicitly selected installation."""
import os
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SKILL = Path(os.environ.get('EXAMPLE_SKILL_ROOT') or ROOT / 'teach-pro').resolve()
FIXTURES = ROOT / 'example/fixtures'
sys.path.insert(0, str(SKILL / 'scripts'))
