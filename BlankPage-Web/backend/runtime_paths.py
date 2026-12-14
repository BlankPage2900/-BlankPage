import os
from pathlib import Path


def data_root() -> Path:
    default = Path(__file__).resolve().parent / "data"
    return Path(os.getenv("BLANKPAGE_DATA_ROOT", str(default))).expanduser().resolve()
