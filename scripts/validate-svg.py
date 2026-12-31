#!/usr/bin/env python3
"""Validate SVG assets for well-formed XML and accessible root metadata."""
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
files = sorted((root / "assets").rglob("*.svg"))
if not files:
    print("No SVG assets found.")
    sys.exit(1)

errors = []
for path in files:
    try:
        tree = ET.parse(path)
        node = tree.getroot()
        if not node.tag.endswith("svg"):
            errors.append(f"{path}: root element is not svg")
            continue
        if not node.attrib.get("viewBox"):
            errors.append(f"{path}: missing viewBox")
        children = list(node)
        if not any(child.tag.endswith("title") for child in children):
            errors.append(f"{path}: missing accessible title element")
        if not any(child.tag.endswith("desc") for child in children):
            errors.append(f"{path}: missing accessible description element")
    except ET.ParseError as exc:
        errors.append(f"{path}: malformed XML: {exc}")

if errors:
    print("\n".join(errors))
    sys.exit(1)

print(f"SVG validation passed: {len(files)} asset(s).")
