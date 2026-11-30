"""Frontend regression: failed poster requests show Hebrew, never raw bodies."""
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_poster_error_messages_node_regressions():
    node = shutil.which('node')
    assert node, 'Install Node 22 to run the frontend regression gate'
    result = subprocess.run([node, 'tests/poster_errors.cjs'], cwd=ROOT, text=True, capture_output=True)
    assert result.returncode == 0, result.stdout + result.stderr
