"""Build a fresh allowlisted Space directory and zip locally. No network access."""
from pathlib import Path
import shutil
import tempfile

here = Path(__file__).resolve().parent
web = here.parents[1]
backend = web / "backend"
files = """
.dockerignore requirements.txt app.py dataset_charts.py engineering_archive.py
engineering_contributor.py engineering_data.py engineering_history.py engineering_permissions.py
engineering_projects.py engineering_storage.py engineering_store.py learning_curriculum.py
learning_memory.py runtime_paths.py varshin_use.csv materials.csv
api/__init__.py api/common.py api/learning.py api/projects.py api/session.py
blankpage_shared/__init__.py blankpage_shared/accounts.py blankpage_shared/bandgap.py
blankpage_shared/gemini.py blankpage_shared/published_content.py
""".split()


def package():
    parent = web / "artifacts"
    parent.mkdir(exist_ok=True)
    output = Path(tempfile.mkdtemp(prefix="hf-learning-", dir=parent))
    for name in files:
        source = backend / name
        if source.resolve() != source or not source.is_file():
            raise ValueError(name)
        (output / name).parent.mkdir(exist_ok=True)
        shutil.copyfile(source, output / name)
    for name in ("README.md", "space_api.py"):
        shutil.copyfile(here / name, output / name)
    docker = (backend / "Dockerfile").read_text(encoding="utf8")
    if docker.count('"app:app"') != 1:
        raise ValueError("Review the backend startup command")
    (output / "Dockerfile").write_text(docker.replace('"app:app"', '"space_api:app"'),
                                       encoding="utf8")
    shutil.make_archive(str(output), "zip", output)
    return output


if __name__ == "__main__":
    print(package().name)
