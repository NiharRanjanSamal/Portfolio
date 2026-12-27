"""One-off: tag globe cells with categories and add side category panels."""
import re
from pathlib import Path

CATS = {
    "ai": ("AI &amp; Machine Learning", "Models for vision, language and prediction.",
           ["TensorFlow", "PyTorch", "Scikit-learn", "OpenCV", "Hugging Face", "LangChain", "OpenAI", "Ollama"]),
    "data": ("Data &amp; Analytics", "Cleaning, exploring and visualising data.",
             ["NumPy", "Pandas", "Matplotlib", "Power BI", "Tableau", "Excel", "Jupyter", "Google Colab", "Kaggle", "Streamlit"]),
    "core": ("Languages &amp; Engineering", "Core languages, robotics and design tools.",
             ["Python", "Java", "Node.js", "ROS", "SolidWorks", "Selenium", "VS Code", "Figma", "Notion"]),
    "backend": ("Backend &amp; Databases", "APIs and the data stores behind them.",
                ["FastAPI", "Flask", "SQL", "PostgreSQL", "MongoDB", "Redis", "Postman"]),
    "cloud": ("Cloud &amp; DevOps", "Shipping, automating and hosting.",
              ["AWS", "Docker", "Docker Compose", "GitHub Actions", "Vercel", "Linux", "Git", "GitHub"]),
    "assist": ("AI Assistants &amp; Automation", "Agents and workflows that speed up building.",
               ["Claude Code", "Cursor", "Google AI Studio", "Antigravity", "n8n", "Hermes", "Perplexity"]),
}
LEFT = ["ai", "data", "core"]
RIGHT = ["backend", "cloud", "assist"]

name_to_cat = {n: c for c, (_, _, names) in CATS.items() for n in names}

p = Path(__file__).resolve().parents[1] / "index.html"
t = p.read_text(encoding="utf-8")
if "brands-stage" in t:
    raise SystemExit("already applied")


def tag(match):
    block = match.group(0)
    name = re.search(r'brands-tool__name">([^<]+)<', block).group(1)
    cat = name_to_cat.get(name)
    if not cat:
        raise SystemExit(f"no category for {name}")
    return block.replace('class="brands-cell"', f'class="brands-cell" data-cat="{cat}"', 1)


t, count = re.subn(
    r'<div class="brands-cell">.*?brands-tool__name">[^<]+</span>', tag, t, flags=re.S
)
print("tagged", count)


def panel(cat_id):
    title, desc, names = CATS[cat_id]
    return (
        f'                <button type="button" class="brands-cat" data-cat-filter="{cat_id}" aria-pressed="false">\n'
        f'                  <span class="brands-cat__count">{len(names):02d}</span>\n'
        f'                  <span class="brands-cat__title">{title}</span>\n'
        f'                  <span class="brands-cat__desc">{desc}</span>\n'
        f"                </button>\n"
    )


def aside(side, ids):
    return (
        f'              <div class="brands-side brands-side--{side}">\n'
        + "".join(panel(i) for i in ids)
        + "              </div>\n"
    )


start = t.index('            <div\n              class="brands-globe"')
# globe closes right before the container's closing tags
end_marker = "\n            </div>\n          </div>\n        </section>"
end = t.index(end_marker, start) + len("\n            </div>")
globe = t[start:end]
globe = "\n".join(("  " + line) if line else line for line in globe.split("\n"))
stage = (
    '            <div class="brands-stage">\n'
    + aside("left", LEFT)
    + globe
    + "\n"
    + aside("right", RIGHT)
    + "            </div>"
)
t = t[:start] + stage + t[end:]
p.write_text(t, encoding="utf-8")
print("done")
