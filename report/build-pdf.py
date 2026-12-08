#!/usr/bin/env python3
"""Turn a lab report (.md) into a PDF, with the screenshots embedded.

Usage (from the project root):
    python3 report/build-pdf.py lab04-report.md

Images are written in the report as ![caption](report/lab04-screenshots/<name>)
without an extension; the script uses <name>.png, .jpg or .jpeg, whichever exists.
A missing screenshot becomes a red dashed box, so you can see what is still to do.
Text in [square brackets] that you still need to fill in is highlighted yellow.
"""
import base64
import html
import re
import subprocess
import sys
from pathlib import Path

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
ROOT = Path(__file__).resolve().parent.parent

CSS = """
@page { size: A4; margin: 18mm 16mm; }
body { font: 10.5pt/1.5 -apple-system, "Helvetica Neue", Arial, sans-serif; color: #1a1a1a; }
h1 { font-size: 20pt; margin: 0 0 4pt; color: #0a4a96; }
h2 { font-size: 14pt; margin: 18pt 0 6pt; color: #0a4a96; break-after: avoid; }
h2:not(:first-of-type) { break-before: page; }
p { margin: 5pt 0; }
code { font: 9pt Menlo, Consolas, monospace; background: #f1f3f6; padding: 0 2pt; border-radius: 3px; }
pre { font: 8.3pt/1.4 Menlo, Consolas, monospace; background: #f6f8fa; border: 1px solid #e1e4e8;
      border-radius: 4px; padding: 7pt 9pt; white-space: pre-wrap; word-break: break-word; }
pre code { background: none; padding: 0; font-size: inherit; }
.file { margin: 10pt 0 0; font-size: 9pt; color: #555; break-after: avoid; }
figure { margin: 10pt 0; break-inside: avoid; }
figure img { max-width: 100%; max-height: 120mm; border: 1px solid #ccc; border-radius: 4px; }
figcaption { font-size: 9pt; color: #555; margin-top: 3pt; }
.missing { border: 2px dashed #c00; color: #c00; padding: 18pt; text-align: center; border-radius: 4px; }
.todo { background: #fff3a0; color: #8a5a00; font-weight: 700; }
hr { display: none; }
"""


def find_image(stem: str) -> Path | None:
    base = ROOT / stem
    for ext in ("", ".png", ".jpg", ".jpeg", ".PNG", ".JPG", ".JPEG", ".heic"):
        p = base.with_name(base.name + ext)
        if p.is_file():
            return p
    return None


def inline(text: str) -> str:
    # Pull out `code` first, so ** or * inside code cannot break bold/italic.
    codes = []

    def stash(m):
        codes.append(f"<code>{html.escape(m.group(1))}</code>")
        return f"\x00{len(codes) - 1}\x00"

    t = re.sub(r"`([^`]+)`", stash, text)
    t = html.escape(t, quote=False)
    t = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", t)
    t = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])", r"<em>\1</em>", t)
    t = re.sub(r"\[(measure|confirm[^\]]*)\]", r'<span class="todo">[\1]</span>', t)
    return re.sub(r"\x00(\d+)\x00", lambda m: codes[int(m.group(1))], t)


def figure(alt: str, src: str) -> str:
    img = find_image(src)
    cap = inline(alt)
    if img is None:
        name = Path(src).name
        return (f'<figure><div class="missing">MISSING SCREENSHOT<br>'
                f'save it as <b>{html.escape(src)}.png</b> (or .jpg)</div>'
                f"<figcaption>{cap}</figcaption></figure>")
    if img.suffix.lower() == ".heic":
        sys.exit(f"{img}: HEIC is not supported, export it as JPG")
    mime = "image/png" if img.suffix.lower() == ".png" else "image/jpeg"
    data = base64.b64encode(img.read_bytes()).decode()
    return f'<figure><img src="data:{mime};base64,{data}"><figcaption>{cap}</figcaption></figure>'


def convert(md: str) -> str:
    out, para = [], []
    lines = md.splitlines()
    i = 0

    def flush():
        if para:
            out.append(f"<p>{inline(' '.join(para))}</p>")
            para.clear()

    while i < len(lines):
        line = lines[i]
        if line.startswith("```"):
            flush()
            code = []
            i += 1
            while i < len(lines) and not lines[i].startswith("```"):
                code.append(lines[i])
                i += 1
            out.append(f"<pre><code>{html.escape(chr(10).join(code))}</code></pre>")
        elif m := re.match(r"^(#{1,3}) (.*)", line):
            flush()
            n = len(m.group(1))
            out.append(f"<h{n}>{inline(m.group(2))}</h{n}>")
        elif m := re.match(r"^!\[(.*)\]\((.+)\)\s*$", line):
            flush()
            out.append(figure(m.group(1), m.group(2)))
        elif re.match(r"^`[^`]+`$", line.strip()) and i + 2 < len(lines) and lines[i + 2].startswith("```"):
            flush()  # a file name line right before a code block
            out.append(f'<p class="file">{inline(line.strip())}</p>')
        elif line.strip() == "---":
            flush()
            out.append("<hr>")
        elif not line.strip():
            flush()
        else:
            para.append(line.strip())
        i += 1
    flush()
    return "\n".join(out)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = ROOT / sys.argv[1]
    body = convert(src.read_text())
    html_path = ROOT / "report" / (src.stem + ".html")
    pdf_path = ROOT / "report" / (src.stem + ".pdf")
    html_path.write_text(
        f'<!doctype html><html><head><meta charset="utf-8"><title>{src.stem}</title>'
        f"<style>{CSS}</style></head><body>{body}</body></html>"
    )
    subprocess.run(
        [CHROME, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
         f"--print-to-pdf={pdf_path}", html_path.as_uri()],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    html_path.unlink()
    missing = re.findall(r"save it as <b>(.+?)\.png</b>", body)
    print(f"Wrote {pdf_path.relative_to(ROOT)}")
    if missing:
        print("Still missing:")
        for m in missing:
            print(f"  - {m}.png")
    if "class=\"todo\"" in body:
        print("Still to fill in: the yellow [measure]/[confirm ...] parts in the .md")


if __name__ == "__main__":
    main()
