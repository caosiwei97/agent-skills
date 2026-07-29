#!/usr/bin/env python3
"""初始化并校验 teach-me HTML 课程。仅使用 Python 标准库。"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse


SKILL_ROOT = Path(__file__).resolve().parent.parent
BUNDLED_CSS = SKILL_ROOT / "assets" / "course.css"
OVERVIEW_TEMPLATE = SKILL_ROOT / "assets" / "overview.template.html"
LESSON_TEMPLATE = SKILL_ROOT / "assets" / "lesson.template.html"
TEMPLATE_VERSION = "2.0.0"

STATE_PROGRESS = {
    "planned": 0,
    "introduced": 25,
    "can-explain": 50,
    "can-apply": 75,
    "durable": 100,
}

STATE_LABELS = {
    "planned": "尚未学习",
    "introduced": "已接触",
    "can-explain": "能讲清",
    "can-apply": "会应用",
    "durable": "已巩固",
}

FORBIDDEN_VISIBLE_LABELS = (
    "Where this fits",
    "You will be able to",
    "Mental model",
    "Mechanism",
    "Worked example",
    "Checkpoint",
    "Recap",
    "Primary sources",
    "Current concept",
    "Learning map",
    "Destination",
    "Course overview",
)

VISIBLE_LABEL_PATTERN = re.compile(
    r"<(?:h[1-3]|span|p|summary)[^>]*>\s*(?:"
    + "|".join(re.escape(label) for label in FORBIDDEN_VISIBLE_LABELS)
    + r")\b",
    re.IGNORECASE,
)

PLACEHOLDER_PATTERN = re.compile(r"\{\{[^{}]+\}\}")
COURSE_FRONTMATTER_PATTERN = re.compile(
    r"\A---\s*\n(?P<body>.*?)\n---\s*\n", re.DOTALL
)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


class CourseHTMLParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.html_attrs: dict[str, str] = {}
        self.body_attrs: dict[str, str] = {}
        self.meta: list[dict[str, str]] = []
        self.links: list[tuple[str, str]] = []
        self.inline_style_count = 0

    def handle_starttag(
        self, tag: str, attrs: list[tuple[str, str | None]]
    ) -> None:
        values = {key: value or "" for key, value in attrs}
        if tag == "html" and not self.html_attrs:
            self.html_attrs = values
        elif tag == "body" and not self.body_attrs:
            self.body_attrs = values
        elif tag == "meta":
            self.meta.append(values)
        elif tag == "style":
            self.inline_style_count += 1

        if tag in {"a", "link"} and values.get("href"):
            self.links.append((tag, values["href"]))
        elif tag == "script" and values.get("src"):
            self.links.append((tag, values["src"]))


def parse_html(path: Path) -> tuple[str, CourseHTMLParser]:
    text = path.read_text(encoding="utf-8")
    parser = CourseHTMLParser()
    parser.feed(text)
    return text, parser


def extract_frontmatter_value(course_text: str, key: str) -> str | None:
    match = COURSE_FRONTMATTER_PATTERN.search(course_text)
    if not match:
        return None
    key_pattern = re.compile(
        rf"^\s*{re.escape(key)}\s*:\s*[\"']?(.*?)[\"']?\s*$",
        re.MULTILINE,
    )
    value_match = key_pattern.search(match.group("body"))
    return value_match.group(1).strip() if value_match else None


def parse_learning_map(course_text: str) -> list[dict[str, str]]:
    nodes: list[dict[str, str]] = []
    in_map = False
    for raw_line in course_text.splitlines():
        line = raw_line.strip()
        if line.startswith("## ") and "知识地图" in line:
            in_map = True
            continue
        if in_map and line.startswith("## "):
            break
        if not in_map or not line.startswith("|"):
            continue

        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if len(cells) < 6:
            continue
        if cells[0] in {"节点 ID", "---"} or set(cells[0]) <= {"-", ":"}:
            continue

        state_match = re.fullmatch(
            r"`?(planned|introduced|can-explain|can-apply|durable)`?", cells[3]
        )
        if not state_match:
            continue
        nodes.append(
            {
                "id": cells[0].strip("`"),
                "title": cells[1],
                "depends_on": cells[2],
                "state": state_match.group(1),
                "lesson": cells[4].strip("`"),
                "evidence": cells[5],
            }
        )
    return nodes


def is_remote_reference(value: str) -> bool:
    parsed = urlparse(value)
    return parsed.scheme in {"http", "https"} or value.startswith("//")


def local_reference_target(source: Path, value: str) -> Path | None:
    if not value or value.startswith(("#", "mailto:", "tel:", "data:")):
        return None
    if is_remote_reference(value):
        return None
    parsed = urlparse(value)
    path_part = unquote(parsed.path)
    if not path_part:
        return None
    return (source.parent / path_part).resolve()


def init_course(course_dir: Path, refresh_style: bool) -> int:
    course_dir = course_dir.resolve()
    assets_dir = course_dir / "assets"
    lessons_dir = course_dir / "lessons"
    assets_dir.mkdir(parents=True, exist_ok=True)
    lessons_dir.mkdir(parents=True, exist_ok=True)

    target_css = assets_dir / "course.css"
    if target_css.exists() and sha256(target_css) != sha256(BUNDLED_CSS):
        if not refresh_style:
            print(
                "ERROR: 课程已有不同的 assets/course.css。"
                "确认迁移后使用 --refresh-style；命令会先保留备份。",
                file=sys.stderr,
            )
            return 1
        backup = assets_dir / f"course.css.before-{TEMPLATE_VERSION}"
        if not backup.exists():
            shutil.copy2(target_css, backup)

    shutil.copy2(BUNDLED_CSS, target_css)
    print(f"课程目录：{course_dir}")
    print(f"已同步基础样式：{target_css}")
    print(f"全览模板：{OVERVIEW_TEMPLATE}")
    print(f"小课模板：{LESSON_TEMPLATE}")
    return 0


def validate_html_file(
    path: Path,
    *,
    expected_locale: str,
    expected_stylesheet: str,
    errors: list[str],
) -> CourseHTMLParser:
    try:
        text, parser = parse_html(path)
    except (OSError, UnicodeError) as exc:
        errors.append(f"{path}: 无法按 UTF-8 读取：{exc}")
        return CourseHTMLParser()

    if PLACEHOLDER_PATTERN.search(text):
        errors.append(f"{path}: 仍有未替换的模板占位符")

    if VISIBLE_LABEL_PATTERN.search(text) or re.search(
        r">\s*State\s*:", text, re.IGNORECASE
    ):
        errors.append(f"{path}: 含英文界面栏目或状态标签")

    if parser.html_attrs.get("lang") != expected_locale:
        errors.append(
            f"{path}: html lang 应为 {expected_locale!r}，"
            f"实际为 {parser.html_attrs.get('lang')!r}"
        )

    viewport_ok = any(meta.get("name") == "viewport" for meta in parser.meta)
    if not viewport_ok:
        errors.append(f"{path}: 缺少 viewport meta")

    version_ok = any(
        meta.get("name") == "teach-me-template"
        and meta.get("content") == TEMPLATE_VERSION
        for meta in parser.meta
    )
    if not version_ok:
        errors.append(f"{path}: 缺少 teach-me-template {TEMPLATE_VERSION} 标记")

    if parser.inline_style_count:
        errors.append(f"{path}: 不允许内联 <style>；必须复用锁定的 course.css")

    stylesheets = [
        href
        for tag, href in parser.links
        if tag == "link" and href.lower().endswith(".css")
    ]
    if stylesheets != [expected_stylesheet]:
        errors.append(
            f"{path}: 样式表必须且只能是 {expected_stylesheet!r}，"
            f"实际为 {stylesheets!r}"
        )

    for tag, value in parser.links:
        if tag in {"link", "script"} and is_remote_reference(value):
            errors.append(f"{path}: 不允许依赖远程样式或脚本：{value}")
        target = local_reference_target(path, value)
        if target is not None and not target.exists():
            errors.append(f"{path}: 本地链接不存在：{value}")

    return parser


def validate_course(course_dir: Path, expected_locale: str) -> int:
    course_dir = course_dir.resolve()
    errors: list[str] = []
    course_file = course_dir / "course.md"
    overview = course_dir / "overview.html"
    course_css = course_dir / "assets" / "course.css"
    lessons_dir = course_dir / "lessons"

    for required in (course_file, overview, course_css):
        if not required.is_file():
            errors.append(f"缺少必需文件：{required}")

    if course_css.is_file() and sha256(course_css) != sha256(BUNDLED_CSS):
        errors.append(
            f"{course_css}: 与 Skill 2.0.0 基础样式不一致；"
            "不要在课程目录中重写 course.css"
        )

    if errors and not course_file.is_file():
        return report_validation(errors, course_dir)

    course_text = course_file.read_text(encoding="utf-8")
    locale = extract_frontmatter_value(course_text, "locale")
    current_node = extract_frontmatter_value(course_text, "current_node")
    if locale != expected_locale:
        errors.append(
            f"{course_file}: frontmatter locale 应为 {expected_locale!r}，"
            f"实际为 {locale!r}"
        )
    if not current_node:
        errors.append(f"{course_file}: frontmatter 缺少 current_node")

    nodes = parse_learning_map(course_text)
    if not 3 <= len(nodes) <= 7:
        errors.append(
            f"{course_file}: 知识地图应有 3–7 个可独立验证节点，实际解析到 {len(nodes)} 个"
        )
    node_by_id = {node["id"]: node for node in nodes}
    if current_node and current_node not in node_by_id:
        errors.append(f"{course_file}: current_node {current_node!r} 不在知识地图中")
    elif current_node and node_by_id[current_node]["state"] == "planned":
        errors.append(f"{course_file}: current_node 不能指向尚未学习节点 {current_node}")

    lesson_paths: set[str] = set()
    for node in nodes:
        lesson_value = node["lesson"]
        if node["state"] == "planned":
            if lesson_value not in {"-", "—", ""}:
                errors.append(
                    f"{course_file}: 尚未学习节点 {node['id']} 不应提前创建小课路径"
                )
            continue

        if lesson_value in {"-", "—", ""}:
            errors.append(
                f"{course_file}: 节点 {node['id']} 已进入 {node['state']}，但没有小课"
            )
            continue
        if lesson_value in lesson_paths:
            errors.append(f"{course_file}: 多个节点共用小课 {lesson_value}")
        lesson_paths.add(lesson_value)
        if not (course_dir / lesson_value).is_file():
            errors.append(f"{course_file}: 小课文件不存在：{lesson_value}")

    overview_parser = CourseHTMLParser()
    if overview.is_file():
        overview_text = overview.read_text(encoding="utf-8")
        overview_parser = validate_html_file(
            overview,
            expected_locale=expected_locale,
            expected_stylesheet="assets/course.css",
            errors=errors,
        )
        if current_node and overview_parser.body_attrs.get("data-current-node") != current_node:
            errors.append(
                f"{overview}: data-current-node 与 course.md 的 current_node 不一致"
            )

        if nodes:
            expected_course_progress = round(
                sum(STATE_PROGRESS[node["state"]] for node in nodes) / len(nodes)
            )
            actual_course_progress = overview_parser.body_attrs.get(
                "data-course-progress"
            )
            if actual_course_progress != str(expected_course_progress):
                errors.append(
                    f"{overview}: 课程进度应为 {expected_course_progress}，"
                    f"实际为 {actual_course_progress!r}"
                )

        for node in nodes:
            node_pattern = re.compile(
                rf"<li\b[^>]*data-node-id=[\"']{re.escape(node['id'])}[\"']"
                rf"[^>]*>(?P<body>.*?)</li>",
                re.DOTALL | re.IGNORECASE,
            )
            node_match = node_pattern.search(overview_text)
            if not node_match:
                errors.append(f"{overview}: 缺少知识路线节点 {node['id']}")
                continue
            node_html = node_match.group("body")
            label = STATE_LABELS[node["state"]]
            progress = STATE_PROGRESS[node["state"]]
            if label not in node_html or f"{progress}%" not in node_html:
                errors.append(
                    f"{overview}: 节点 {node['id']} 应显示 {label} · {progress}%"
                )

    for node in nodes:
        lesson_value = node["lesson"]
        if lesson_value in {"-", "—", ""}:
            continue
        lesson_path = course_dir / lesson_value
        if not lesson_path.is_file():
            continue
        parser = validate_html_file(
            lesson_path,
            expected_locale=expected_locale,
            expected_stylesheet="../assets/course.css",
            errors=errors,
        )
        body_state = parser.body_attrs.get("data-state")
        body_progress = parser.body_attrs.get("data-progress")
        if parser.body_attrs.get("data-node-id") != node["id"]:
            errors.append(
                f"{lesson_path}: data-node-id 与 course.md 节点 {node['id']} 不一致"
            )
        if body_state != node["state"]:
            errors.append(
                f"{lesson_path}: data-state 应为 {node['state']!r}，"
                f"实际为 {body_state!r}"
            )
        expected_progress = str(STATE_PROGRESS[node["state"]])
        if body_progress != expected_progress:
            errors.append(
                f"{lesson_path}: {node['state']} 的阶段进度应为 "
                f"{expected_progress}，实际为 {body_progress!r}"
            )
        text = lesson_path.read_text(encoding="utf-8")
        expected_label = STATE_LABELS[node["state"]]
        if expected_label not in text:
            errors.append(f"{lesson_path}: 缺少中文状态标签 {expected_label!r}")

    if lessons_dir.is_dir():
        registered = {
            (course_dir / node["lesson"]).resolve()
            for node in nodes
            if node["lesson"] not in {"-", "—", ""}
        }
        for lesson in lessons_dir.glob("*.html"):
            if lesson.resolve() not in registered:
                errors.append(f"{lesson}: 小课没有登记在 course.md 知识地图中")

    return report_validation(errors, course_dir)


def report_validation(errors: list[str], course_dir: Path) -> int:
    if errors:
        print(f"课程校验失败：{course_dir}", file=sys.stderr)
        for error in errors:
            print(f"- {error}", file=sys.stderr)
        return 1
    print(f"课程校验通过：{course_dir}")
    return 0


def print_mapping(as_json: bool) -> int:
    payload = {
        state: {"label": STATE_LABELS[state], "progress": progress}
        for state, progress in STATE_PROGRESS.items()
    }
    if as_json:
        print(json.dumps(payload, ensure_ascii=False, indent=2))
    else:
        for state, item in payload.items():
            print(f"{state:12} -> {item['label']} · {item['progress']}%")
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="初始化并校验 teach-me HTML 课程"
    )
    subparsers = parser.add_subparsers(dest="command", required=True)

    init_parser = subparsers.add_parser("init", help="创建课程目录并复制锁定样式")
    init_parser.add_argument("course_dir", type=Path)
    init_parser.add_argument(
        "--refresh-style",
        action="store_true",
        help="备份并替换已有的不同样式",
    )

    validate_parser = subparsers.add_parser("validate", help="校验课程产物")
    validate_parser.add_argument("course_dir", type=Path)
    validate_parser.add_argument("--locale", default="zh-CN")

    mapping_parser = subparsers.add_parser("mapping", help="显示状态与进度映射")
    mapping_parser.add_argument("--json", action="store_true")
    return parser


def main() -> int:
    args = build_parser().parse_args()
    if args.command == "init":
        return init_course(args.course_dir, args.refresh_style)
    if args.command == "validate":
        return validate_course(args.course_dir, args.locale)
    if args.command == "mapping":
        return print_mapping(args.json)
    raise AssertionError(f"未知命令：{args.command}")


if __name__ == "__main__":
    raise SystemExit(main())
