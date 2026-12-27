"""Regenerate brand SVGs as valid markup (white icons on dark section)."""
import re
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "assets" / "img" / "brands"
SI_VERSIONS = ("14.0.0", "13.21.0", "12.0.0", "11.6.0")

# Additional tools (file name -> simple-icons slug)
EXTRA_SLUGS = {
    "tool-postgresql.svg": "postgresql",
    "tool-ros.svg": "ros",
    "tool-solidworks.svg": "dassaultsystemes",
    "tool-fastapi.svg": "fastapi",
    "tool-flask.svg": "flask",
    "tool-nodejs.svg": "nodedotjs",
    "tool-postman.svg": "postman",
    "tool-redis.svg": "redis",
    "tool-mongodb.svg": "mongodb",
    "tool-linux.svg": "linux",
    "tool-huggingface.svg": "huggingface",
    "tool-langchain.svg": "langchain",
    "tool-openai.svg": "openai",
    "tool-ollama.svg": "ollama",
    "tool-perplexity.svg": "perplexity",
    "tool-jupyter.svg": "jupyter",
    "tool-colab.svg": "googlecolab",
    "tool-kaggle.svg": "kaggle",
    "tool-streamlit.svg": "streamlit",
    "tool-excel.svg": "microsoftexcel",
    "tool-tableau.svg": "tableau",
    "tool-github.svg": "github",
    "tool-vscode.svg": "visualstudiocode",
    "tool-dockercompose.svg": "docker",
    "tool-githubactions.svg": "githubactions",
    "tool-vercel.svg": "vercel",
    "tool-notion.svg": "notion",
    "tool-figma.svg": "figma",
}

ICON_SLUGS = {
    "tool-python.svg": "python",
    "tool-java.svg": "openjdk",
    "tool-numpy.svg": "numpy",
    "tool-pandas.svg": "pandas",
    "tool-selenium.svg": "selenium",
    "tool-sql.svg": "mysql",
    "tool-git.svg": "git",
    "tool-powerbi.svg": "powerbi",
    "tool-aws.svg": "amazonaws",
    "tool-scikitlearn.svg": "scikitlearn",
    "tool-tensorflow.svg": "tensorflow",
    "tool-docker.svg": "docker",
    "tool-pytorch.svg": "pytorch",
    "tool-opencv.svg": "opencv",
    "tool-claude.svg": "claude",
    "tool-googlegemini.svg": "googlegemini",
    "tool-n8n.svg": "n8n",
    "tool-hermes.svg": "hermes",
}

CUSTOM_ICON_URLS = {
    "tool-cursor.svg": (
        "https://raw.githubusercontent.com/simple-icons/simple-icons/"
        "develop/icons/cursor.svg"
    ),
}

# Google Antigravity arch mark (simplified single-path, white on dark)
ANTIGRAVITY_PATH = (
    "M12 3.25c-3.9 0-6.75 3.15-6.75 7.35 0 2.85 1.45 5.35 3.7 6.85"
    "H8.65L11.2 9.1c.45-1.15 1.15-1.7 1.8-1.7s1.35.55 1.8 1.7l2.55 8.35h-1.3"
    "c2.25-1.5 3.7-4 3.7-6.85C18.75 6.4 15.9 3.25 12 3.25z"
)


def fetch_url(url: str) -> str:
    return urllib.request.urlopen(url, timeout=25).read().decode("utf-8")


def extract_path(raw: str) -> str:
    match = re.search(r'd="([^"]+)"', raw)
    if not match:
        raise ValueError("No path in SVG")
    return match.group(1)


def fetch_path(slug: str) -> str:
    last_err: Exception | None = None
    for version in SI_VERSIONS:
        url = f"https://cdn.jsdelivr.net/npm/simple-icons@{version}/icons/{slug}.svg"
        try:
            return extract_path(fetch_url(url))
        except Exception as err:  # noqa: BLE001
            last_err = err
    raise RuntimeError(f"Could not fetch icon for {slug}") from last_err


def write_icon(path: Path, d: str) -> None:
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" '
        'width="48" height="48" aria-hidden="true">'
        f'<path fill="#ffffff" d="{d}"/></svg>'
    )
    path.write_text(svg, encoding="utf-8")


def main() -> None:
    for name, slug in ICON_SLUGS.items():
        d = fetch_path(slug)
        write_icon(ROOT / name, d)
        print("icon", name)

    for name, url in CUSTOM_ICON_URLS.items():
        d = extract_path(fetch_url(url))
        write_icon(ROOT / name, d)
        print("custom", name)

    for name, slug in EXTRA_SLUGS.items():
        write_icon(ROOT / name, fetch_path(slug))
        print("icon", name)

    # Matplotlib: multi-shape Devicon mark recoloured to white
    raw = fetch_url(
        "https://cdn.jsdelivr.net/gh/devicons/devicon/icons/matplotlib/matplotlib-plain.svg"
    )
    inner = re.search(r"<svg[^>]*>(.*)</svg>", raw, re.S).group(1)
    inner = re.sub(r"fill=\"#[0-9a-fA-F]{3,8}\"", "fill=\"#ffffff\"", inner)
    (ROOT / "tool-matplotlib.svg").write_text(
        "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 128 128\" "
        "width=\"48\" height=\"48\" aria-hidden=\"true\">" + inner + "</svg>",
        encoding="utf-8",
    )
    print("custom tool-matplotlib.svg")

    write_icon(ROOT / "tool-antigravity.svg", ANTIGRAVITY_PATH)
    print("custom", "tool-antigravity.svg")

    print("done", len(ICON_SLUGS) + len(CUSTOM_ICON_URLS) + 1, "files")


if __name__ == "__main__":
    main()