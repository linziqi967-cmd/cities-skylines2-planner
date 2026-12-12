"""Apply or restore the simplified-Chinese Map Texture Replacer 3.0.1.0 patch."""
import argparse
import hashlib
import json
import os
from pathlib import Path


VERSION = "3.0.1.0"
ORIGINAL = "96bacfe2e70b31705934b65e9707746edc9050bb2a82643f123935c986ce96af"
MOD_ID = "76050_16"
LABELS = {
    "Map Texture Replacer": "地图纹理替换",
    "Creator Tools": "创作工具", "Camera Height": "镜头离地高度",
    "Tiling Changed": "贴图平铺已调整", "Loading...": "加载中…",
    "Default": "原版", "Load Image...": "导入图片…",
    "Load from zip...": "从 ZIP 导入…", "Reset": "重置", "Reset ": "重置",
    "Grass": "草地", "Dirt": "裸土", "Rock": "岩石", "Painted": "涂绘层", "Common": "通用",
    "Base Pack": "基础贴图包",
    "Grass Diffuse": "草地颜色贴图", "Grass Normal": "草地法线贴图",
    "Dirt Diffuse": "裸土颜色贴图", "Dirt Normal": "裸土法线贴图",
    "Rock Diffuse": "岩石颜色贴图", "Rock Normal": "岩石法线贴图",
    "Replace grass, dirt and cliff map textures. Click to open options":
        "替换地图的草地、裸土和岩壁贴图。点击打开面板。",
}

FIELD_JS = r"""
const mapTextureZhSuffix = {
    'Far Tiling':'远景平铺','Mid Tiling':'中景平铺','Near Tiling':'近景平铺',
    'Depth Scale X':'深度缩放 X','Depth Scale Y':'深度缩放 Y',
    'Mid Blend Start':'中景混合起点','Mid Blend End':'中景混合终点',
    'Far Blend Start':'远景混合起点','Far Blend End':'远景混合终点',
    'Dirt Override':'裸土覆盖','Splat Range':'贴图混合范围',
    'Blur Depth':'模糊深度','Height Offset':'高程偏移'
};
const mapTextureZhCommon = {
    'Triplanar Height Map Blending':'三向投影高度图混合',
    'Triplanar Blend Strength Y':'三向投影 Y 轴混合强度',
    'Splat Multiplier':'贴图混合倍率','Splat Power':'贴图混合指数',
    'Blur Depth Near Blur Depth':'近景模糊深度','Blur Depth Far Blur Depth':'远景模糊深度',
    'Blur Depth Near Distance':'近景模糊距离','Blur Depth Far Distance':'远景模糊距离'
};
function mapTextureZhField(label) {
    if (mapTextureZhCommon[label]) return mapTextureZhCommon[label];
    const match = /^(Grass|Dirt|Rock|Extra\s?[1-4]) (.+)$/.exec(label);
    if (!match || !mapTextureZhSuffix[match[2]]) return label;
    const group = {Grass:'草地',Dirt:'裸土',Rock:'岩石'}[match[1]] || '涂绘层 ' + match[1].slice(-1);
    return group + ' · ' + mapTextureZhSuffix[match[2]];
}
function mapTextureZhAlert(text) {
    return typeof text === 'string'
        ? text.replace(/^Original value ([^,]+), changed to new system default$/, '原值为 $1，已改用新系统默认值')
        : text;
}
"""

SETTINGS = {
    "InUniversalModMenu": ("将按钮放进通用模组菜单", "开启后，从通用模组菜单打开面板。关闭时按钮位于左上角。"),
    "ShowDownloadedPacks": ("显示已下载的贴图包", "在下拉列表中显示来自 Paradox Mods 的贴图包。"),
    "ShowLocalPacks": ("显示本地贴图包", "在下拉列表中显示本地 Mods 文件夹中的贴图包。"),
    "ShowCameraHeight": ("显示镜头离地高度", "在右上角显示当前镜头距地面的高度。"),
    "ModVersion": ("模组版本", "当前安装的模组版本。"),
    "ResetModSettings": ("重置全部设置", "将模组设置恢复至默认值。"),
}


def digest(blob):
    return hashlib.sha256(blob).hexdigest()


def options_dictionary():
    mod = "MapTextureReplacer.MapTextureReplacer.Mod"
    options = f"{mod}.MapTextureReplacerOptions"
    output = {f"Options.SECTION[{mod}]": LABELS["Map Texture Replacer"]}
    for group, translate in (("DisplayGroup","显示"),("CreatorToolsGroup","创作工具"),("OtherGroup","其他")):
        output[f"Options.GROUP[{mod}.{group}]"] = translate
    for key, (label, description) in SETTINGS.items():
        output[f"Options.OPTION[{options}.{key}]"] = label
        output[f"Options.OPTION_DESCRIPTION[{options}.{key}]"] = description
    output[f"Options.OPTION_WARNING[{options}.ResetModSettings]"] = "确定要重置此模组的全部设置吗？"
    return (json.dumps(output, ensure_ascii=False, indent=2)+"\n").encode("utf8")


def translate(original):
    if digest(original) != ORIGINAL:
        raise ValueError("The input is not the known Map Texture Replacer UI bundle")
    text = original.decode("utf-8-sig") if original.startswith(b"\xef\xbb\xbf") else original.decode("utf8")
    for english, chinese in LABELS.items():
        old = json.dumps(english)
        if old not in text:
            raise ValueError(f"Expected label missing: {english}")
        text = text.replace(old, json.dumps(chinese, ensure_ascii=False))
    replacements = {
        "title:n.label,min:n.min": "title:mapTextureZhField(n.label),min:n.min",
        "alert:n.alert,onChange": "alert:mapTextureZhAlert(n.alert),onChange",
        '`Extra ${t} Diffuse`': '`涂绘层 ${t} 颜色贴图`',
        '`Extra ${t} Normal`': '`涂绘层 ${t} 法线贴图`',
    }
    for old, new in replacements.items():
        if text.count(old) != 1:
            raise ValueError(f"Unexpected bundle structure: {old}")
        text = text.replace(old, new)
    return (FIELD_JS+"\n"+text).encode("utf8")


def atomic_write(path, blob):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix+".mtr-zh.tmp")
    tmp.write_bytes(blob)
    os.replace(tmp, path)


def install(mode, game, backup_dir):
    mod = game / ".cache/Mods/pdx_mods" / MOD_ID
    bundle = mod / "MapTextureReplacer.mjs"
    locale = mod / "lang/zh-HANS.json"
    backup = backup_dir / "MapTextureReplacer.original.mjs"
    old = bundle.read_bytes()
    existing_locale = locale.read_bytes() if locale.exists() else None
    dictionary = options_dictionary()
    if mode == "apply":
        original = backup.read_bytes() if backup.exists() else old
        result = translate(original)
        if old not in (original, result) or existing_locale not in (None, dictionary):
            raise ValueError("The current bundle or language pack has other changes")
        if not backup.exists():
            atomic_write(backup, original)
        atomic_write(locale, dictionary)
        atomic_write(bundle, result)
    else:
        original = backup.read_bytes()
        result = translate(original)
        if old not in (original, result) or existing_locale not in (None, dictionary):
            raise ValueError("The current bundle or language pack has other changes")
        atomic_write(bundle, original)
        if existing_locale == dictionary:
            locale.unlink()
    print(json.dumps({"mode":mode,"version":VERSION,"bundleSha256":digest(bundle.read_bytes()),
                      "languageKeys":len(json.loads(dictionary)),"backup":str(backup)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("apply", "restore", "build"))
    parser.add_argument("--input", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--game", type=Path, default=Path.home()/"AppData/LocalLow/Colossal Order/Cities Skylines II")
    parser.add_argument("--backup", type=Path, default=(Path.home() / ".cs2-planner/backups/mtr-zh-3.0.1"))
    args = parser.parse_args()
    if args.mode == "build":
        if not args.input or not args.output:
            parser.error("build needs --input and --output")
        atomic_write(args.output, translate(args.input.read_bytes()))
    else:
        install(args.mode, args.game, args.backup)
