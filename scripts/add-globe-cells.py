"""One-off: append extra tool cells to the skills globe in index.html."""
from pathlib import Path

items = [
    ("postgresql", "PostgreSQL"), ("ros", "ROS"), ("solidworks", "SolidWorks"),
    ("fastapi", "FastAPI"), ("flask", "Flask"), ("nodejs", "Node.js"),
    ("postman", "Postman"), ("redis", "Redis"), ("mongodb", "MongoDB"),
    ("linux", "Linux"), ("huggingface", "Hugging Face"), ("langchain", "LangChain"),
    ("openai", "OpenAI"), ("ollama", "Ollama"), ("perplexity", "Perplexity"),
    ("jupyter", "Jupyter"), ("colab", "Google Colab"), ("kaggle", "Kaggle"),
    ("streamlit", "Streamlit"), ("excel", "Excel"), ("tableau", "Tableau"),
    ("matplotlib", "Matplotlib"), ("github", "GitHub"), ("vscode", "VS Code"),
    ("dockercompose", "Docker Compose"), ("githubactions", "GitHub Actions"),
    ("vercel", "Vercel"), ("notion", "Notion"), ("figma", "Figma"),
]

cell = (
    '        <div class="brands-cell"><div class="brands-tool">\n'
    '          <img src="assets/img/brands/tool-{slug}.svg" alt="" width="140" height="40" '
    'loading="eager" decoding="async" aria-hidden="true" class="brands-tool__icon" />\n'
    '          <span class="brands-tool__name">{name}</span>\n'
    '        </div></div>\n'
)

p = Path(__file__).resolve().parents[1] / "index.html"
t = p.read_text(encoding="utf-8")
if "tool-postgresql.svg" in t:
    raise SystemExit("already added")
i = t.index(">Hermes</span>")
j = t.index("</div>", i) + len("</div>")  # closes .brands-tool
j = t.index("</div>", j) + len("</div>")  # closes .brands-cell
new = "".join(cell.format(slug=s, name=n) for s, n in items)
t = t[:j] + "\n" + new.rstrip("\n") + t[j:]
p.write_text(t, encoding="utf-8")
print(t.count('class="brands-cell"'))
