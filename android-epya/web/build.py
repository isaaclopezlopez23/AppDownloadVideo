#!/usr/bin/env python3
"""Genera la app web autocontenida (un único HTML sin dependencias externas).

Junta app.css, app.js, el banco de preguntas (data/q_*.js), el temario (study/*.md)
y las tarjetas (study/flashcards.txt) en:
  - ../app/src/main/assets/index.html   (lo que carga la APK)
  - dist/EPYA2026_Estudio.html          (versión para abrir en cualquier navegador)

Uso: python3 build.py
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
VERSION = "1.0.0"


def log(msg: str) -> None:
    print(f"[{dt.datetime.now():%H:%M:%S}] {msg}")


def parse_study() -> list:
    docs = []
    for path in sorted((HERE / "study").glob("*.md")):
        text = path.read_text(encoding="utf-8")
        m = re.search(r"<!--\s*d:\s*(\w+)\s*-->", text)
        dom = m.group(1) if m else "exam"
        title = re.search(r"^# (.+)$", text, re.M).group(1).strip()
        parts = re.split(r"^## (.+)$", text, flags=re.M)
        sections = []
        for i in range(1, len(parts), 2):
            sections.append({"title": parts[i].strip(), "md": parts[i + 1].strip()})
        if not sections:
            raise ValueError(f"{path.name}: sin secciones '## '")
        docs.append({"id": path.stem, "d": dom, "title": title, "sections": sections})
        log(f"Temario {path.name}: {len(sections)} secciones")
    return docs


def parse_cards() -> list:
    raw = (HERE / "study" / "flashcards.txt").read_text(encoding="utf-8")
    cards = []
    for block in re.split(r"\n\s*\n", raw):
        lines = [l for l in block.strip().splitlines() if not l.startswith("#")]
        if not lines:
            continue
        d = q = None
        a_lines = []
        for line in lines:
            if line.startswith("D: "):
                d = line[3:].strip()
            elif line.startswith("Q: "):
                q = line[3:].strip()
            elif line.startswith("A: "):
                a_lines.append(line[3:].strip())
            elif a_lines:
                a_lines.append(line.strip())
        if not (d and q and a_lines):
            raise ValueError(f"Tarjeta mal formada:\n{block}")
        cards.append({"id": f"C{len(cards) + 1:03d}", "d": d, "q": q, "a": "\n".join(a_lines)})
    log(f"Tarjetas: {len(cards)}")
    return cards


def main() -> int:
    t0 = dt.datetime.now()
    css = (HERE / "app.css").read_text(encoding="utf-8")
    js = (HERE / "app.js").read_text(encoding="utf-8")
    qfiles = sorted((HERE / "data").glob("q_*.js"))
    qjs = "\n".join(p.read_text(encoding="utf-8") for p in qfiles)
    log(f"Ficheros de preguntas: {', '.join(p.name for p in qfiles)}")
    study = parse_study()
    cards = parse_cards()

    def safe(s: str) -> str:
        return s.replace("</script", "<\\/script")

    data_js = (f"window.APP_VERSION={json.dumps(VERSION)};\n"
               f"window.STUDY={json.dumps(study, ensure_ascii=False)};\n"
               f"window.CARDS={json.dumps(cards, ensure_ascii=False)};\n")
    html = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="dark light">
<title>EPYA 2026 · Preparación</title>
<style>
{css}
</style>
</head>
<body>
<script>
{safe(qjs)}
{safe(data_js)}
</script>
<script>
{safe(js)}
</script>
</body>
</html>
"""
    outputs = [HERE.parent / "app" / "src" / "main" / "assets" / "index.html",
               HERE / "dist" / "EPYA2026_Estudio.html"]
    for out in outputs:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html, encoding="utf-8")
        log(f"Escrito {out.relative_to(HERE.parent)} ({out.stat().st_size / 1024:.0f} KB)")
    log(f"Resumen: {len(study)} temas, {len(cards)} tarjetas, 0 errores. "
        f"Tiempo: {(dt.datetime.now() - t0).total_seconds():.2f} s")
    return 0


if __name__ == "__main__":
    sys.exit(main())
