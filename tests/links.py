#!/usr/bin/env python3
"""Link checker leve para documentação e entrada HTML (sem rede).

Valida caminhos relativos de links/imagens em README, docs/*.md,
data/CHANGELOG.md e atributos href/src/srcset de index.html. Links externos
(http, https, mailto) são sintaticamente ignorados para não tornar o CI
dependente de sites de terceiros.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
MD_FILES = [ROOT / "README.md", ROOT / "data" / "CHANGELOG.md", *sorted((ROOT / "docs").glob("*.md"))]
MD_LINK = re.compile(r"!?\[[^\]]*\]\(([^)]+)\)")
FENCE = re.compile(r"```.*?```", re.S)
HTML_ATTR = re.compile(r"""\b(?:href|src|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)')""", re.I)


def local_target(raw):
    href = raw.strip().strip("<>").strip()
    if not href or href.startswith(("#", "http://", "https://", "mailto:", "tel:", "data:", "javascript:")):
        return None
    return unquote(href.split("#", 1)[0].split("?", 1)[0])


def main():
    missing = []
    checked = 0
    files = 0
    for path in MD_FILES:
        if not path.exists():
            continue
        files += 1
        text = FENCE.sub("", path.read_text(encoding="utf-8"))
        for match in MD_LINK.finditer(text):
            rel = local_target(match.group(1))
            if rel is None:
                continue
            checked += 1
            target = (path.parent / rel).resolve()
            if not target.exists():
                missing.append(f"{path.relative_to(ROOT)} -> {match.group(1)}")

    index = ROOT / "index.html"
    if index.exists():
        files += 1
        html = index.read_text(encoding="utf-8")
        for match in HTML_ATTR.finditer(html):
            raw = match.group(1) if match.group(1) is not None else match.group(2)
            if "srcset" in match.group(0).split("=", 1)[0].lower():
                candidates = [part.strip().split(" ")[0] for part in raw.split(",")]
            else:
                candidates = [raw]
            for candidate in candidates:
                rel = local_target(candidate)
                if rel is None:
                    continue
                checked += 1
                target = (index.parent / rel).resolve()
                if not target.exists():
                    missing.append(f"index.html -> {candidate}")

    if missing:
        print(f"LINKS FALHOU — {len(missing)} referência(s) ausente(s):", file=sys.stderr)
        for item in missing:
            print("  " + item, file=sys.stderr)
        sys.exit(1)
    print(f"LINKS OK — {checked} referências internas verificadas em {files} arquivos.")


if __name__ == "__main__":
    main()
