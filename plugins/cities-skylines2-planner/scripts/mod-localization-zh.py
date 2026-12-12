"""Install or restore the Simplified Chinese UI patches for supported CS2 mods."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile


DATA = Path(__file__).resolve().parent.parent / "data" / "mod-localization-zh.json"
GAME = Path.home() / "AppData/LocalLow/Colossal Order/Cities Skylines II"
BACKUPS = (Path.home() / ".cs2-planner/backups/mod-localization-zh")


def encode(value):
    return json.dumps(value, ensure_ascii=False)


def digest(blob):
    return hashlib.sha256(blob).hexdigest()


def change(text, old, new):
    if old not in text:
        raise ValueError(f"Expected source text not found: {old}")
    return text.replace(old, new)


def translated_bundle(mod, baseline, spec):
    if digest(baseline) != spec["sha256"]:
        raise ValueError(f"Unexpected {mod} {spec['version']} UI fingerprint")
    text = baseline.decode("utf-8-sig")
    for original, chinese in spec.get("fragments", {}).items():
        text = change(text, original, chinese)
    for original, chinese in spec["ui"].items():
        text = change(text, encode(original), encode(chinese))

    strings = spec.get("dynamic")
    if strings:
        # Native callbacks still return original strings. Translate only when rendering them.
        prefixes = sorted((key for key in strings if key.endswith(" ")), key=len, reverse=True)
        patterns = spec.get("dynamicPatterns", [])
        helper = (
            f"\nconst cs2ZhText = new Map({encode(list(strings.items()))});\n"
            f"const cs2ZhPrefixes = {encode(prefixes)};\n"
            f"const cs2ZhPatterns = {encode(patterns)}.map(([pattern, value]) => [new RegExp(pattern), value]);\n"
            "function cs2Zh(value) {\n"
            "    if (typeof value !== 'string') return value;\n"
            "    if (cs2ZhText.has(value)) return cs2ZhText.get(value);\n"
            "    for (const [pattern, to] of cs2ZhPatterns) {\n"
            "        if (pattern.test(value)) return value.replace(pattern, to);\n"
            "    }\n"
            "    for (const from of cs2ZhPrefixes) {\n"
            "        if (value.startsWith(from)) return cs2ZhText.get(from) + value.slice(from.length);\n"
            "    }\n"
            "    return value;\n"
            "}\n"
        )
        text += helper
        for source in spec.get("displayExpressions", []):
            old, new = source
            text = change(text, old, new)
    return text.encode("utf-8")


def setting_dictionary(mod, spec):
    if "settings" not in spec:
        return None
    section = f"{mod}.{mod}.Mod"
    result = {f"Options.SECTION[{section}]": spec["title"], f"Options.TAB[{section}.Main]": spec.get("tab", "通用")}
    for name, label in spec["groups"].items():
        result[f"Options.GROUP[{section}.{name}]"] = label
    for name, (label, description, *warning) in spec["settings"].items():
        key = f"{section}.{spec.get('settingType', 'Setting')}.{name}"
        result[f"Options.OPTION[{key}]"] = label
        result[f"Options.OPTION_DESCRIPTION[{key}]"] = description
        if warning:
            result[f"Options.WARNING[{key}]"] = warning[0]
    for option_type, labels in spec.get("enumLabels", {}).items():
        for name, label in labels.items():
            result[f"Options.{section}.{option_type}[{name}]"] = label
    result.update(spec.get("localeEntries", {}))
    return (json.dumps(result, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def read(path):
    return path.read_bytes() if path.exists() else None


def replace_file(path, data):
    if data is None:
        path.unlink(missing_ok=True)
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, suffix=".tmp", delete=False) as staged:
        temp = Path(staged.name)
        staged.write(data)
    try:
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def install(mode, game, backups, definitions):
    changes = []
    report = {}
    for mod, spec in definitions.items():
        root = game / ".cache" / "Mods" / "pdx_mods" / spec["package"]
        bundle = root / f"{mod}.mjs"
        backup = backups / spec["package"] / f"{mod}.original.mjs"
        current = bundle.read_bytes()
        saved = read(backup)
        baseline = saved if saved is not None else current
        localized = translated_bundle(mod, baseline, spec)
        if current not in (baseline, localized):
            raise ValueError(f"{bundle} contains another modification")
        if saved is None and mode == "apply":
            changes.append((backup, None, baseline))
        desired = localized if mode == "apply" else baseline
        changes.append((bundle, current, desired))
        dictionary = setting_dictionary(mod, spec)
        if dictionary is not None:
            locale = root / "lang" / "zh-HANS.json"
            existing = read(locale)
            if existing not in (None, dictionary):
                raise ValueError(f"{locale} already contains another language pack")
            changes.append((locale, existing, dictionary if mode == "apply" else None))
        report[mod] = {
            "version": spec["version"], "uiSha256": digest(desired),
            "settingsEntries": len(json.loads(dictionary)) if dictionary else 0,
        }

    written = []
    try:
        for path, before, after in changes:
            if before == after:
                continue
            if read(path) != before:
                raise ValueError(f"File changed during preflight: {path}")
            replace_file(path, after)
            written.append((path, before))
    except Exception:
        for path, before in reversed(written):
            replace_file(path, before)
        raise
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("apply", "restore", "build"))
    parser.add_argument("--game", type=Path, default=GAME)
    parser.add_argument("--backup", type=Path, default=BACKUPS)
    parser.add_argument("--translations", type=Path, default=DATA)
    parser.add_argument("--mod", action="append", help="Select one supported module. Repeat for more than one.")
    parser.add_argument("--input", type=Path, help="Build source directory, with one mod subfolder per bundle.")
    parser.add_argument("--output", type=Path, help="Build destination directory.")
    args = parser.parse_args()
    definitions = json.loads(args.translations.read_text(encoding="utf-8-sig"))
    if args.mod:
        unknown = sorted(set(args.mod).difference(definitions))
        if unknown:
            parser.error("Unsupported module: " + ", ".join(unknown))
        definitions = {name: definitions[name] for name in args.mod}
    if args.mode == "build":
        if not args.input or not args.output:
            parser.error("build requires --input and --output")
        for mod, spec in definitions.items():
            filename = f"{mod}.mjs"
            localized = translated_bundle(mod, (args.input / mod / filename).read_bytes(), spec)
            replace_file(args.output / filename, localized)
    else:
        print(json.dumps(install(args.mode, args.game, args.backup, definitions), indent=2))


if __name__ == "__main__":
    main()
