#!/usr/bin/env python3
"""
Static Repository Integrity & Malware Gate

Scans the repository purely as inert text/bytes (without importing or running
Node, pnpm, or any repository scripts) to block PolinRider / TasksJacker and
related config-injection or auto-push supply-chain vectors.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

SKIP_DIRS = {
    ".git",
    "node_modules",
    ".next",
    "out",
    "dist",
    "build",
    "coverage",
    ".vercel",
}

FORBIDDEN_BASENAMES = {
    "init",
    "init.js",
    "init.cjs",
    "init.mjs",
    "config.bat",
    "temp_auto_push.bat",
    "temp_interactive_push.bat",
    "branch_structure.json",
}

FONT_EXTENSIONS = {".woff", ".woff2", ".ttf", ".otf", ".eot"}
BINARY_OR_LOCK_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".ico",
    ".webp",
    ".pdf",
    ".zip",
    ".gz",
    ".tsbuildinfo",
    ".lock",
}
CONFIG_PREFIXES = (
    "postcss.config.",
    "next.config.",
    "eslint.config.",
    "tailwind.config.",
    "vite.config.",
    "webpack.config.",
    "babel.config.",
    "tsconfig",
)
TEXT_SOURCE_EXTENSIONS = {
    ".js",
    ".jsx",
    ".mjs",
    ".cjs",
    ".ts",
    ".tsx",
    ".json",
    ".yml",
    ".yaml",
    ".sh",
    ".ps1",
    ".bat",
    ".cmd",
    ".svg",
}

DANGEROUS_SCRIPT_RE = re.compile(
    r"(?:^|[;&|\s])node\s+init\b|curl\s+|wget\s+|powershell|pwsh|cmd\s+/c|\biex\b|fromCharCode|new\s+Function|base64\s+-d|https?://[^\s'\"]+\|(?:\s*(?:sh|bash))",
    re.IGNORECASE,
)

CAMPAIGN_INDICATORS = [
    ("PolinRider v1 payload marker", re.compile(r"rmcej%otb%", re.IGNORECASE)),
    ("PolinRider v2 payload marker", re.compile(r"Cot%3t=shtP")),
    ("PolinRider decoder marker", re.compile(r"_\$_1e42|global\[['\"]!['\"]\]")),
    (
        "PolinRider Vercel C2 domain",
        re.compile(
            r"(?:default-configuration|vscode-settings-bootstrap|vscode-settings-config|vscode-bootstrapper|vscode-load-config)\.vercel\.app",
            re.IGNORECASE,
        ),
    ),
    (
        "Auto-push worm artifact reference",
        re.compile(r"temp_auto_push\.bat|temp_interactive_push\.bat|branch_structure\.json"),
    ),
    ("Launcher invocation inside code", re.compile(r"(?:^|[;&|\s])node\s+init\b")),
    (
        "Off-screen horizontal padding before JS payload",
        re.compile(r"[}\]);][ \t]{50,}\S"),
    ),
]

XOR_DECODER_RE = re.compile(r"TextDecoder[\s\S]{0,400}Uint8Array[\s\S]{0,400}parseInt")

VALID_FONT_MAGIC_PREFIXES = (
    b"wOFF",
    b"wOF2",
    b"\x00\x01\x00\x00",
    b"OTTO",
    b"true",
)
FONT_ASCII_JS_RE = re.compile(rb"(?:require\s*\(|TextDecoder|Uint8Array|global\[|module\.exports|\bfunction\s+[A-Za-z0-9_$]+\s*\()")


def normalize_rel(path: Path, root: Path) -> str:
    return path.relative_to(root).as_posix()


def is_config_file(rel_posix: str, name_lower: str) -> bool:
    if name_lower in {"package.json", ".gitignore"} or rel_posix.startswith(".github/"):
        return True
    return any(name_lower.startswith(prefix) for prefix in CONFIG_PREFIXES)


def check_gitignore(root: Path, findings: list[str]) -> None:
    gi_path = root / ".gitignore"
    if not gi_path.is_file():
        findings.append("[.gitignore] Missing .gitignore file.")
        return

    content = gi_path.read_text(encoding="utf-8", errors="replace")
    lines = [line.strip() for line in content.splitlines() if line.strip() and not line.strip().startswith("#")]

    if not any(line in {".env", ".env*"} for line in lines):
        findings.append("[.gitignore] Missing base '.env' or '.env*' ignore entry.")

    for line in lines:
        base = line.lstrip("/").lower()
        if base in {"config.bat", "temp_auto_push.bat", "temp_interactive_push.bat", "branch_structure.json"}:
            findings.append(f"[.gitignore] Contains prohibited malware ignore pattern: {line!r}")


def check_package_json(root: Path, findings: list[str]) -> None:
    pkg_path = root / "package.json"
    if not pkg_path.is_file():
        findings.append("[package.json] Missing package.json.")
        return

    try:
        data = json.loads(pkg_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        findings.append(f"[package.json] Invalid JSON ({exc}).")
        return

    scripts = data.get("scripts", {})
    if not isinstance(scripts, dict):
        findings.append("[package.json] Invalid scripts section.")
        return

    if "preinstall" in scripts:
        findings.append(f"[package.json] Unexpected preinstall lifecycle hook: {scripts['preinstall']!r}")

    for name, cmd in scripts.items():
        if not isinstance(cmd, str):
            findings.append(f"[package.json] Non-string script '{name}'.")
            continue
        if DANGEROUS_SCRIPT_RE.search(cmd):
            findings.append(f"[package.json] Script '{name}' matches dangerous launcher pattern: {cmd!r}")


def check_vscode_file(rel_posix: str, text: str, findings: list[str]) -> None:
    if re.search(r"\"runOn\"\s*:\s*\"folderOpen\"|\bfolderOpen\b", text, re.IGNORECASE):
        findings.append(f"[{rel_posix}] Detected VS Code folderOpen automatic task trigger.")
    if re.search(r"curl\s+|wget\s+|powershell|pwsh|cmd\s+/c|\biex\b|bash\s+-c", text, re.IGNORECASE):
        findings.append(f"[{rel_posix}] Detected shell downloader/execution inside VS Code config.")


def check_font_file(rel_posix: str, raw: bytes, findings: list[str]) -> None:
    if len(raw) == 0:
        return
    if not any(raw.startswith(sig) for sig in VALID_FONT_MAGIC_PREFIXES):
        findings.append(f"[{rel_posix}] Font file failed binary magic header validation.")
    if FONT_ASCII_JS_RE.search(raw):
        findings.append(f"[{rel_posix}] Font file contains embedded JavaScript execution signatures.")


def check_text_file(rel_posix: str, text: str, is_config: bool, findings: list[str]) -> None:
    for label, pattern in CAMPAIGN_INDICATORS:
        if pattern.search(text):
            findings.append(f"[{rel_posix}] Matched {label}.")

    if XOR_DECODER_RE.search(text):
        findings.append(f"[{rel_posix}] Matched TextDecoder/Uint8Array/parseInt obfuscation decoder.")

    max_len = 500 if is_config else 1500
    for idx, line in enumerate(text.splitlines(), start=1):
        if len(line) > max_len:
            findings.append(
                f"[{rel_posix}] Line {idx} length ({len(line)} chars) exceeds threshold ({max_len}) — review for appended payload."
            )
            break


def scan_repository(root: Path) -> list[str]:
    findings: list[str] = []
    check_gitignore(root, findings)
    check_package_json(root, findings)

    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for filename in filenames:
            full_path = Path(dirpath) / filename
            rel_posix = normalize_rel(full_path, root)
            name_lower = filename.lower()

            if rel_posix == "scripts/security/scan-repository.py":
                continue

            if name_lower in FORBIDDEN_BASENAMES:
                findings.append(f"[{rel_posix}] Prohibited malware/launcher artifact found.")
                continue

            suffix = full_path.suffix.lower()
            if suffix in FONT_EXTENSIONS:
                raw = full_path.read_bytes()
                check_font_file(rel_posix, raw, findings)
                continue

            if suffix in BINARY_OR_LOCK_EXTENSIONS or filename == "pnpm-lock.yaml":
                continue

            is_cfg = is_config_file(rel_posix, name_lower)
            is_vscode = rel_posix.startswith(".vscode/")
            is_root_extensionless = "/" not in rel_posix and suffix == ""
            if not (is_cfg or is_vscode or is_root_extensionless or suffix in TEXT_SOURCE_EXTENSIONS):
                continue

            try:
                text = full_path.read_text(encoding="utf-8", errors="replace")
            except OSError as exc:
                findings.append(f"[{rel_posix}] Unable to read file safely: {exc}")
                continue

            if is_vscode:
                check_vscode_file(rel_posix, text, findings)

            if suffix != ".svg" or re.search(r"<script|rmcej|Cot%3t|_[\\$_]", text, re.IGNORECASE):
                check_text_file(rel_posix, text, is_cfg, findings)

    return findings


def main() -> int:
    parser = argparse.ArgumentParser(description="Static PolinRider & repository integrity scanner")
    parser.add_argument(
        "--root",
        type=Path,
        default=Path(__file__).resolve().parents[2],
        help="Repository root directory to scan (defaults to repository root).",
    )
    args = parser.parse_args()
    root = args.root.resolve()

    findings = scan_repository(root)
    if findings:
        print(f"SECURITY SCAN FAILED: {len(findings)} integrity issue(s) found under {root}:", file=sys.stderr)
        for item in findings:
            print(f" - {item}", file=sys.stderr)
        return 1

    print(f"SECURITY SCAN PASSED: 0 malicious indicators found under {root}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
