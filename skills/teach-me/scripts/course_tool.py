#!/usr/bin/env python3
"""初始化并校验 teach-me HTML 课程。仅使用 Python 标准库。"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sys
from html import unescape
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlparse


SKILL_ROOT = Path(__file__).resolve().parent.parent
BUNDLED_CSS = SKILL_ROOT / "assets" / "course.css"
BUNDLED_JS = SKILL_ROOT / "assets" / "course.js"
OVERVIEW_TEMPLATE = SKILL_ROOT / "assets" / "overview.template.html"
LESSON_TEMPLATE = SKILL_ROOT / "assets" / "lesson.template.html"
TEMPLATE_VERSION = "2.3.0"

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

LESSON_REQUIRED_STATES = {"can-explain", "can-apply", "durable"}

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

SOURCE_ANCHOR_PATTERN = re.compile(
    r"(?:[\w./-]+\.(?:c|cc|cpp|cs|go|java|js|jsx|kt|md|mjs|php|py|rb|rs|"
    r"swift|ts|tsx|ya?ml)):\d+(?:-\d+)?",
    re.IGNORECASE,
)
HIGH_RISK_TRANSLATION_TERMS = (
    "归一化",
    "谓词",
    "外溢",
    "步进",
    "装配",
    "护栏",
    "租约",
)
MAX_VISIBLE_CODE_PER_PARAGRAPH = 2
MAX_SENTENCE_CHARS = 88
VISUAL_TYPES = {
    "none",
    "flow",
    "sequence",
    "state",
    "structure",
    "interactive",
}

INTERACTION_STATES = {
    "teaching",
    "awaiting-ready",
    "awaiting-answer",
    "awaiting-section-choice",
    "paused",
    "completed",
}

PENDING_PROMPT_TYPES = {
    "readiness",
    "capability-question",
    "section-choice",
}

EMPTY_NODE_VALUES = {"", "-", "—", "null", "~", "none"}
NODE_ID_PATTERN = re.compile(r"^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$")

MECHANISM_DIMENSIONS = {"mechanism", "explanation", "机制", "解释"}
SECONDARY_DIMENSIONS = {
    "prediction",
    "boundary",
    "comparison",
    "discrimination",
    "预测",
    "边界",
    "比较",
    "辨别",
}
APPLICATION_DIMENSIONS = {
    "application",
    "transfer",
    "应用",
    "迁移",
    "真实作品",
}
DURABLE_DIMENSIONS = {
    "durable",
    "retention",
    "review",
    "巩固",
    "保持",
    "复习",
    "间隔",
}
SOUND_QUALITIES = {"sound", "strong", "reliable", "可靠", "强"}


def lesson_required_for_state(state: str) -> bool:
    return state in LESSON_REQUIRED_STATES


def validate_node_lesson_paths(
    course_dir: Path,
    course_file: Path,
    nodes: list[dict[str, str]],
    errors: list[str],
) -> None:
    lesson_paths: set[str] = set()
    lessons_root = (course_dir / "lessons").resolve()
    for node in nodes:
        lesson_value = node["lesson"]
        if node["state"] == "planned":
            if lesson_value not in {"-", "—", ""}:
                errors.append(
                    f"{course_file}: 尚未学习节点 {node['id']} 不应提前创建小课路径"
                )
            continue

        if lesson_value in {"-", "—", ""}:
            if lesson_required_for_state(node["state"]):
                errors.append(
                    f"{course_file}: 节点 {node['id']} 已进入 {node['state']}，"
                    "但没有阶段性小课"
                )
            continue
        if lesson_value in lesson_paths:
            errors.append(f"{course_file}: 多个节点共用小课 {lesson_value}")
        lesson_paths.add(lesson_value)
        lesson_target = (course_dir / lesson_value).resolve()
        if lesson_target.parent != lessons_root:
            errors.append(
                f"{course_file}: 小课路径必须直接位于 lessons/：{lesson_value}"
            )
            continue
        if not lesson_target.is_file():
            errors.append(f"{course_file}: 小课文件不存在：{lesson_value}")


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
        self.inline_script_count = 0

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
        elif tag == "script" and not values.get("src"):
            self.inline_script_count += 1

        if tag in {"a", "link"} and values.get("href"):
            self.links.append((tag, values["href"]))
        elif tag == "script" and values.get("src"):
            self.links.append((tag, values["src"]))


def parse_html(path: Path) -> tuple[str, CourseHTMLParser]:
    text = path.read_text(encoding="utf-8")
    parser = CourseHTMLParser()
    parser.feed(text)
    return text, parser


def class_blocks(html_text: str, class_name: str) -> list[str]:
    pattern = re.compile(
        rf"<(?P<tag>[a-z0-9]+)\b"
        rf"(?=[^>]*\bclass=[\"'][^\"']*\b{re.escape(class_name)}\b[^\"']*[\"'])"
        rf"[^>]*>(?P<body>.*?)</(?P=tag)>",
        re.IGNORECASE | re.DOTALL,
    )
    return [match.group("body") for match in pattern.finditer(html_text)]


def remove_tag_blocks(html_text: str, tags: tuple[str, ...]) -> str:
    cleaned = html_text
    for tag in tags:
        cleaned = re.sub(
            rf"<{tag}\b[^>]*>.*?</{tag}>",
            " ",
            cleaned,
            flags=re.IGNORECASE | re.DOTALL,
        )
    return cleaned


def remove_class_blocks(html_text: str, class_name: str) -> str:
    pattern = re.compile(
        rf"<(?P<tag>[a-z0-9]+)\b"
        rf"(?=[^>]*\bclass=[\"'][^\"']*\b{re.escape(class_name)}\b[^\"']*[\"'])"
        rf"[^>]*>.*?</(?P=tag)>",
        re.IGNORECASE | re.DOTALL,
    )
    return pattern.sub(" ", html_text)


def visible_text(html_text: str) -> str:
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", html_text))).strip()


def lesson_main_html(html_text: str) -> str:
    match = re.search(
        r"<main\b[^>]*\bid=[\"']小课正文[\"'][^>]*>(?P<body>.*?)</main>",
        html_text,
        re.IGNORECASE | re.DOTALL,
    )
    return match.group("body") if match else html_text


def primary_teaching_html(html_text: str) -> str:
    main = lesson_main_html(html_text)
    main = re.sub(
        r"<section\b(?=[^>]*\baria-labelledby=[\"']参考资料标题[\"'])"
        r"[^>]*>.*?</section>",
        " ",
        main,
        flags=re.IGNORECASE | re.DOTALL,
    )
    main = remove_class_blocks(main, "source-detail")
    return remove_tag_blocks(main, ("details", "pre", "nav", "footer"))


def concise_snippet(text: str, limit: int = 54) -> str:
    compact = re.sub(r"\s+", " ", text).strip()
    return compact if len(compact) <= limit else compact[: limit - 1] + "…"


def validate_lesson_readability(
    path: Path,
    text: str,
    parser: CourseHTMLParser,
    errors: list[str],
) -> None:
    source_mode = parser.body_attrs.get("data-source-mode")
    if source_mode not in {"general", "code"}:
        errors.append(
            f"{path}: body data-source-mode 必须是 'general' 或 'code'"
        )

    plain_blocks = class_blocks(text, "plain-first")
    if not plain_blocks:
        errors.append(f"{path}: 缺少 .plain-first“一句话先懂”")
    for block in plain_blocks:
        if "<code" in block.lower() or SOURCE_ANCHOR_PATTERN.search(visible_text(block)):
            errors.append(
                f"{path}: .plain-first 不得包含代码标识符、源码路径或行号"
            )

    source_blocks = class_blocks(text, "source-detail")
    if source_mode == "code" and not source_blocks:
        errors.append(f"{path}: 缺少 .source-detail 源码证据折叠区")

    visual_type = parser.body_attrs.get("data-visual-type")
    if visual_type not in VISUAL_TYPES:
        errors.append(
            f"{path}: body data-visual-type 必须是 "
            "none、flow、sequence、state、structure 或 interactive"
        )

    visual_blocks = class_blocks(text, "visual-explainer")
    visual_intros = class_blocks(text, "visual-intro")
    visual_takeaways = class_blocks(text, "visual-takeaway")
    if visual_type == "none" and visual_blocks:
        errors.append(
            f"{path}: data-visual-type 为 none 时不应保留 .visual-explainer"
        )
    elif visual_type in VISUAL_TYPES - {"none"}:
        if not visual_blocks:
            errors.append(f"{path}: {visual_type} 图解缺少 .visual-explainer")
        if not visual_intros:
            errors.append(f"{path}: 图解前缺少 .visual-intro“看图提示”")
        if not visual_takeaways:
            errors.append(f"{path}: 图解后缺少 .visual-takeaway“读图重点”")

        kind_match = re.search(
            r"<[a-z0-9]+\b"
            r"(?=[^>]*\bclass=[\"'][^\"']*\bvisual-explainer\b[^\"']*[\"'])"
            r"(?=[^>]*\bdata-visual-kind=[\"'](?P<kind>[^\"']+)[\"'])"
            r"[^>]*>",
            text,
            flags=re.IGNORECASE,
        )
        if not kind_match or kind_match.group("kind") != visual_type:
            actual_kind = kind_match.group("kind") if kind_match else None
            errors.append(
                f"{path}: .visual-explainer 的 data-visual-kind 应为 "
                f"{visual_type!r}，实际为 {actual_kind!r}"
            )

        if visual_type == "interactive":
            if not class_blocks(text, "visual-stepper"):
                errors.append(
                    f"{path}: interactive 图解必须使用 .visual-stepper"
                )
            steps = re.findall(
                r"\bdata-visual-step=[\"']([^\"']+)[\"']",
                text,
                flags=re.IGNORECASE,
            )
            panels = re.findall(
                r"\bdata-visual-panel=[\"']([^\"']+)[\"']",
                text,
                flags=re.IGNORECASE,
            )
            if len(steps) < 2 or set(steps) != set(panels):
                errors.append(
                    f"{path}: 交互图至少需要两个一一对应的 "
                    "data-visual-step / data-visual-panel"
                )

    step_flows = class_blocks(text, "step-flow")
    for flow in step_flows:
        articles = re.findall(
            r"<article\b[^>]*>(.*?)</article>",
            flow,
            flags=re.IGNORECASE | re.DOTALL,
        )
        if len(articles) >= 3 and visual_type == "none":
            errors.append(
                f"{path}: 工作机制有 {len(articles)} 个步骤，"
                "应先选择合适的图解，不能使用 data-visual-type='none'"
            )
        for index, article in enumerate(articles, start=1):
            if source_mode == "code" and not class_blocks(article, "source-detail"):
                errors.append(
                    f"{path}: 工作机制第 {index} 步缺少 .source-detail 源码证据"
                )
            heading_match = re.search(
                r"<h3\b[^>]*>(.*?)</h3>",
                article,
                flags=re.IGNORECASE | re.DOTALL,
            )
            if not heading_match:
                continue
            heading = visible_text(heading_match.group(1))
            english_tokens = re.findall(r"[A-Za-z][A-Za-z0-9_-]*", heading)
            if len(english_tokens) > 1:
                errors.append(
                    f"{path}: 步骤标题应写成中文动作句，英文/代码词过多："
                    f"{heading!r}"
                )

    primary = primary_teaching_html(text)

    for paragraph in re.findall(
        r"<p\b[^>]*>(.*?)</p>",
        primary,
        flags=re.IGNORECASE | re.DOTALL,
    ):
        code_count = len(
            re.findall(r"<code\b", paragraph, flags=re.IGNORECASE)
        )
        paragraph_text = visible_text(paragraph)
        if code_count > MAX_VISIBLE_CODE_PER_PARAGRAPH:
            errors.append(
                f"{path}: 主叙事一段包含 {code_count} 个代码标识符，"
                f"最多保留 {MAX_VISIBLE_CODE_PER_PARAGRAPH} 个；其余移入源码证据："
                f"{concise_snippet(paragraph_text)!r}"
            )
        if SOURCE_ANCHOR_PATTERN.search(paragraph_text):
            errors.append(
                f"{path}: 主叙事含源码行号，应移入 .source-detail："
                f"{concise_snippet(paragraph_text)!r}"
            )

    explained_terms: set[str] = set()
    for match in re.finditer(
        r"<span\b(?=[^>]*\bclass=[\"'][^\"']*\bexplained-term\b[^\"']*[\"'])"
        r"(?P<attrs>[^>]*)>(?P<body>.*?)</span>",
        text,
        flags=re.IGNORECASE | re.DOTALL,
    ):
        data_plain = re.search(
            r"\bdata-plain=[\"'](?P<value>[^\"']+)[\"']",
            match.group("attrs"),
            flags=re.IGNORECASE,
        )
        if not data_plain or not data_plain.group("value").strip():
            errors.append(
                f"{path}: .explained-term 必须提供非空 data-plain 日常解释"
            )
            continue
        term_text = visible_text(match.group("body"))
        explained_terms.update(
            term for term in HIGH_RISK_TRANSLATION_TERMS if term in term_text
        )

    primary_text = visible_text(primary)
    for term in HIGH_RISK_TRANSLATION_TERMS:
        if term in primary_text and term not in explained_terms:
            errors.append(
                f"{path}: 主叙事中的“{term}”需要先改写成具体动作；"
                "确为核心术语时用 .explained-term 和 data-plain 标注首次出现"
            )

    readable_blocks = re.findall(
        r"<(?:p|li)\b[^>]*>(.*?)</(?:p|li)>",
        primary,
        flags=re.IGNORECASE | re.DOTALL,
    )
    for block in readable_blocks:
        block_text = visible_text(block)
        for sentence in re.split(r"(?<=[。！？!?])\s*", block_text):
            sentence_length = len(re.sub(r"\s+", "", sentence))
            if sentence_length > MAX_SENTENCE_CHARS:
                errors.append(
                    f"{path}: 句子约 {sentence_length} 字，建议拆成单一判断："
                    f"{concise_snippet(sentence)!r}"
                )
                break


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


def extract_markdown_section(course_text: str, heading: str) -> str:
    match = re.search(
        rf"^##\s+{re.escape(heading)}\s*$\n(?P<body>.*?)(?=^##\s+|\Z)",
        course_text,
        flags=re.MULTILINE | re.DOTALL,
    )
    return match.group("body") if match else ""


def extract_list_field(section_text: str, label: str) -> str | None:
    match = re.search(
        rf"^\s*-\s*{re.escape(label)}\s*[：:]\s*(.*?)\s*$",
        section_text,
        flags=re.MULTILINE,
    )
    return match.group(1).strip() if match else None


def has_meaningful_value(value: str | None) -> bool:
    if value is None:
        return False
    compact = value.strip()
    if compact.lower() in EMPTY_NODE_VALUES or compact in {"尚未填写", "待填写"}:
        return False
    return not re.fullmatch(r"\{[^{}]*\}|\{\{[^{}]*\}\}", compact)


def validate_intake(
    course_file: Path,
    course_text: str,
    errors: list[str],
) -> None:
    section = extract_markdown_section(course_text, "开课摸底")
    if not section:
        errors.append(f"{course_file}: 缺少“开课摸底”章节")
        return

    required_fields = (
        "学习情境",
        "可观察终点",
        "能力样本",
        "样本回答与证据",
        "个性化决定",
    )
    for field in required_fields:
        value = extract_list_field(section, field)
        if not has_meaningful_value(value):
            errors.append(f"{course_file}: 开课摸底缺少有效的“{field}”")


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


def parse_evidence_table(course_text: str) -> list[dict[str, str]]:
    entries: list[dict[str, str]] = []
    section = extract_markdown_section(course_text, "概念证据")
    for raw_line in section.splitlines():
        line = raw_line.strip()
        if not line.startswith("|"):
            continue
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if len(cells) < 6:
            continue
        if cells[0] in {"节点 ID", "---"} or set(cells[0]) <= {"-", ":"}:
            continue
        entries.append(
            {
                "id": cells[0].strip("`"),
                "dimension": cells[1].strip("`"),
                "evidence": cells[2],
                "quality": cells[3].strip("`").lower(),
                "date": cells[4],
                "review": cells[5],
            }
        )
    return entries


def parse_dependencies(value: str) -> list[str]:
    compact = value.strip().strip("`")
    if compact.lower() in EMPTY_NODE_VALUES:
        return []
    return [
        item.strip().strip("`")
        for item in re.split(r"[,，、\s]+", compact)
        if item.strip().strip("`")
    ]


def validate_learning_map(
    course_file: Path,
    nodes: list[dict[str, str]],
    errors: list[str],
) -> dict[str, dict[str, str]]:
    node_ids = [node["id"] for node in nodes]
    duplicates = sorted(
        node_id for node_id in set(node_ids) if node_ids.count(node_id) > 1
    )
    for node_id in duplicates:
        errors.append(f"{course_file}: 节点 ID 重复：{node_id}")

    node_by_id = {node["id"]: node for node in nodes}
    for node in nodes:
        if not NODE_ID_PATTERN.fullmatch(node["id"]):
            errors.append(
                f"{course_file}: 节点 ID 只能使用小写 ASCII 字母、数字和连字符："
                f"{node['id']!r}"
            )
        dependencies = parse_dependencies(node["depends_on"])
        for dependency in dependencies:
            if dependency == node["id"]:
                errors.append(f"{course_file}: 节点 {node['id']} 不能依赖自身")
            elif dependency not in node_by_id:
                errors.append(
                    f"{course_file}: 节点 {node['id']} 依赖不存在的节点 "
                    f"{dependency}"
                )

    visiting: set[str] = set()
    visited: set[str] = set()

    def visit(node_id: str, trail: list[str]) -> None:
        if node_id in visiting:
            cycle_start = trail.index(node_id) if node_id in trail else 0
            cycle = trail[cycle_start:] + [node_id]
            errors.append(
                f"{course_file}: 知识地图依赖成环：{' -> '.join(cycle)}"
            )
            return
        if node_id in visited or node_id not in node_by_id:
            return
        visiting.add(node_id)
        trail.append(node_id)
        for dependency in parse_dependencies(node_by_id[node_id]["depends_on"]):
            visit(dependency, trail)
        trail.pop()
        visiting.remove(node_id)
        visited.add(node_id)

    for node_id in node_by_id:
        visit(node_id, [])
    return node_by_id


def evidence_matches(dimension: str, aliases: set[str]) -> bool:
    lowered = dimension.lower()
    return any(alias.lower() in lowered for alias in aliases)


def validate_evidence(
    course_file: Path,
    nodes: list[dict[str, str]],
    entries: list[dict[str, str]],
    errors: list[str],
) -> None:
    node_ids = {node["id"] for node in nodes}
    for entry in entries:
        if entry["id"] not in node_ids:
            errors.append(
                f"{course_file}: 概念证据引用不存在的节点 {entry['id']}"
            )
        if not has_meaningful_value(entry["evidence"]):
            errors.append(
                f"{course_file}: 节点 {entry['id']} 的证据内容为空或仍是占位符"
            )

    for node in nodes:
        state = node["state"]
        if state in {"planned", "introduced"}:
            continue
        sound_entries = [
            entry
            for entry in entries
            if entry["id"] == node["id"]
            and entry["quality"] in SOUND_QUALITIES
            and has_meaningful_value(entry["evidence"])
        ]
        requirements: list[tuple[str, set[str]]] = [
            ("mechanism", MECHANISM_DIMENSIONS),
            ("prediction/boundary/comparison/discrimination", SECONDARY_DIMENSIONS),
        ]
        if state in {"can-apply", "durable"}:
            requirements.append(("application/transfer", APPLICATION_DIMENSIONS))
        if state == "durable":
            requirements.append(("durable/retention/review", DURABLE_DIMENSIONS))

        for label, aliases in requirements:
            if not any(
                evidence_matches(entry["dimension"], aliases)
                for entry in sound_entries
            ):
                errors.append(
                    f"{course_file}: 节点 {node['id']} 状态为 {state}，"
                    f"缺少 {label} 的 sound 证据"
                )


def normalized_node_value(value: str | None) -> str | None:
    if value is None:
        return None
    compact = value.strip().strip("\"'")
    return None if compact.lower() in EMPTY_NODE_VALUES else compact


def validate_interaction_state(
    course_file: Path,
    nodes: list[dict[str, str]],
    node_by_id: dict[str, dict[str, str]],
    current_node: str | None,
    interaction_state: str | None,
    pending_node: str | None,
    pending_prompt: str | None,
    errors: list[str],
) -> None:
    if interaction_state not in INTERACTION_STATES:
        errors.append(
            f"{course_file}: interaction_state 必须是 "
            "teaching、awaiting-ready、awaiting-answer、"
            "awaiting-section-choice、paused 或 completed，"
            f"实际为 {interaction_state!r}"
        )
        return

    if pending_node and pending_node not in node_by_id:
        errors.append(
            f"{course_file}: pending_node {pending_node!r} 不在知识地图中"
        )

    if (
        interaction_state in {"teaching", "awaiting-ready", "awaiting-answer"}
        and pending_node
    ):
        errors.append(
            f"{course_file}: {interaction_state} 状态下 pending_node 必须为空"
        )

    if interaction_state == "awaiting-section-choice":
        if not current_node or current_node not in node_by_id:
            return
        if node_by_id[current_node]["state"] not in {"can-apply", "durable"}:
            errors.append(
                f"{course_file}: awaiting-section-choice 要求当前节点至少 "
                "达到 can-apply"
            )
        if not pending_node:
            errors.append(
                f"{course_file}: awaiting-section-choice 必须提供 pending_node"
            )
        elif pending_node in node_by_id:
            if pending_node == current_node:
                errors.append(
                    f"{course_file}: pending_node 不能与 current_node 相同"
                )
            if node_by_id[pending_node]["state"] != "planned":
                errors.append(
                    f"{course_file}: pending_node {pending_node} 必须仍为 planned"
                )
            unmet = [
                dependency
                for dependency in parse_dependencies(
                    node_by_id[pending_node]["depends_on"]
                )
                if dependency in node_by_id
                and node_by_id[dependency]["state"]
                not in {"can-apply", "durable"}
            ]
            if unmet:
                errors.append(
                    f"{course_file}: pending_node {pending_node} 仍有未满足依赖："
                    f"{', '.join(unmet)}"
                )

    if interaction_state == "completed":
        if pending_node:
            errors.append(f"{course_file}: completed 状态下 pending_node 必须为空")
        incomplete = [
            node["id"]
            for node in nodes
            if node["state"] not in {"can-apply", "durable"}
        ]
        if incomplete:
            errors.append(
                f"{course_file}: completed 仍有未完成节点：{', '.join(incomplete)}"
            )


def validate_pending_interaction(
    course_file: Path,
    course_text: str,
    interaction_state: str | None,
    pending_prompt: str | None,
    errors: list[str],
) -> None:
    section = extract_markdown_section(course_text, "待处理交互")
    if not section:
        errors.append(f"{course_file}: 缺少“待处理交互”章节")
        return

    prompt_id = normalized_node_value(extract_list_field(section, "ID"))
    prompt_type = extract_list_field(section, "类型")
    prompt_text = extract_list_field(section, "提示")
    target_evidence = extract_list_field(section, "目标证据")

    expected_type = {
        "awaiting-ready": "readiness",
        "awaiting-answer": "capability-question",
        "awaiting-section-choice": "section-choice",
    }.get(interaction_state)

    if expected_type and not pending_prompt:
        errors.append(
            f"{course_file}: {interaction_state} 必须提供 pending_prompt"
        )
        return

    if not pending_prompt:
        if (
            prompt_id
            or has_meaningful_value(prompt_type)
            or has_meaningful_value(prompt_text)
            or has_meaningful_value(target_evidence)
        ):
            errors.append(
                f"{course_file}: pending_prompt 为空，但“待处理交互”仍有"
                "未关闭的提示"
            )
        return

    if not NODE_ID_PATTERN.fullmatch(pending_prompt):
        errors.append(
            f"{course_file}: pending_prompt 只能使用小写 ASCII 字母、"
            f"数字和连字符：{pending_prompt!r}"
        )
    if prompt_id != pending_prompt:
        errors.append(
            f"{course_file}: pending_prompt 与“待处理交互”的 ID 不一致"
        )
    if prompt_type not in PENDING_PROMPT_TYPES:
        errors.append(
            f"{course_file}: 待处理交互类型必须是 readiness、"
            "capability-question 或 section-choice"
        )
    if expected_type and prompt_type != expected_type:
        errors.append(
            f"{course_file}: {interaction_state} 要求待处理交互类型为 "
            f"{expected_type}"
        )
    if not has_meaningful_value(prompt_text):
        errors.append(f"{course_file}: 待处理交互缺少有效的“提示”")
    if prompt_type == "capability-question" and not has_meaningful_value(
        target_evidence
    ):
        errors.append(
            f"{course_file}: capability-question 缺少有效的“目标证据”"
        )
    if interaction_state in {"teaching", "completed"}:
        errors.append(
            f"{course_file}: {interaction_state} 状态下 pending_prompt 必须为空"
        )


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
    target_js = assets_dir / "course.js"
    resources = (
        (BUNDLED_CSS, target_css),
        (BUNDLED_JS, target_js),
    )
    for bundled, target in resources:
        if target.exists() and sha256(target) != sha256(bundled):
            if not refresh_style:
                print(
                    f"ERROR: 课程已有不同的 {target.relative_to(course_dir)}。"
                    "确认迁移后使用 --refresh-style；命令会先保留备份。",
                    file=sys.stderr,
                )
                return 1
            backup = target.with_name(
                f"{target.name}.before-{TEMPLATE_VERSION}"
            )
            if not backup.exists():
                shutil.copy2(target, backup)

    for bundled, target in resources:
        shutil.copy2(bundled, target)
    print(f"课程目录：{course_dir}")
    print(f"已同步基础样式：{target_css}")
    print(f"已同步图解交互：{target_js}")
    print(f"全览模板：{OVERVIEW_TEMPLATE}")
    print(f"小课模板：{LESSON_TEMPLATE}")
    return 0


def validate_html_file(
    path: Path,
    *,
    expected_locale: str,
    expected_stylesheet: str,
    expected_script: str | None,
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
    if parser.inline_script_count:
        errors.append(f"{path}: 不允许内联 <script>；必须复用锁定的 course.js")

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

    scripts = [value for tag, value in parser.links if tag == "script"]
    expected_scripts = [expected_script] if expected_script else []
    if scripts != expected_scripts:
        errors.append(
            f"{path}: 脚本必须是 {expected_scripts!r}，实际为 {scripts!r}"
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
    course_js = course_dir / "assets" / "course.js"
    lessons_dir = course_dir / "lessons"

    for required in (course_file, overview, course_css, course_js):
        if not required.is_file():
            errors.append(f"缺少必需文件：{required}")

    if course_css.is_file() and sha256(course_css) != sha256(BUNDLED_CSS):
        errors.append(
            f"{course_css}: 与 Skill {TEMPLATE_VERSION} 基础样式不一致；"
            "不要在课程目录中重写 course.css"
        )
    if course_js.is_file() and sha256(course_js) != sha256(BUNDLED_JS):
        errors.append(
            f"{course_js}: 与 Skill {TEMPLATE_VERSION} 图解脚本不一致；"
            "不要在课程目录中重写 course.js"
        )

    if errors and not course_file.is_file():
        return report_validation(errors, course_dir)

    course_text = course_file.read_text(encoding="utf-8")
    locale = extract_frontmatter_value(course_text, "locale")
    current_node = extract_frontmatter_value(course_text, "current_node")
    interaction_state = extract_frontmatter_value(
        course_text, "interaction_state"
    )
    pending_node = normalized_node_value(
        extract_frontmatter_value(course_text, "pending_node")
    )
    pending_prompt_raw = extract_frontmatter_value(course_text, "pending_prompt")
    pending_prompt = normalized_node_value(pending_prompt_raw)
    if locale != expected_locale:
        errors.append(
            f"{course_file}: frontmatter locale 应为 {expected_locale!r}，"
            f"实际为 {locale!r}"
        )
    if not current_node:
        errors.append(f"{course_file}: frontmatter 缺少 current_node")
    if pending_prompt_raw is None:
        errors.append(f"{course_file}: frontmatter 缺少 pending_prompt")

    validate_intake(course_file, course_text, errors)

    nodes = parse_learning_map(course_text)
    if not 3 <= len(nodes) <= 7:
        errors.append(
            f"{course_file}: 知识地图应有 3–7 个可独立验证节点，实际解析到 {len(nodes)} 个"
        )
    node_by_id = validate_learning_map(course_file, nodes, errors)
    if current_node and current_node not in node_by_id:
        errors.append(f"{course_file}: current_node {current_node!r} 不在知识地图中")

    evidence_entries = parse_evidence_table(course_text)
    validate_evidence(course_file, nodes, evidence_entries, errors)
    validate_interaction_state(
        course_file,
        nodes,
        node_by_id,
        current_node,
        interaction_state,
        pending_node,
        pending_prompt,
        errors,
    )
    validate_pending_interaction(
        course_file,
        course_text,
        interaction_state,
        pending_prompt,
        errors,
    )

    validate_node_lesson_paths(course_dir, course_file, nodes, errors)

    overview_parser = CourseHTMLParser()
    if overview.is_file():
        overview_text = overview.read_text(encoding="utf-8")
        overview_parser = validate_html_file(
            overview,
            expected_locale=expected_locale,
            expected_stylesheet="assets/course.css",
            expected_script=None,
            errors=errors,
        )
        if current_node and overview_parser.body_attrs.get("data-current-node") != current_node:
            errors.append(
                f"{overview}: data-current-node 与 course.md 的 current_node 不一致"
            )
        if (
            interaction_state
            and overview_parser.body_attrs.get("data-interaction-state")
            != interaction_state
        ):
            errors.append(
                f"{overview}: data-interaction-state 与 course.md 的 "
                "interaction_state 不一致"
            )
        overview_pending_node = normalized_node_value(
            overview_parser.body_attrs.get("data-pending-node")
        )
        if overview_pending_node != pending_node:
            errors.append(
                f"{overview}: data-pending-node 与 course.md 的 pending_node "
                "不一致"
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
        lesson_path = (course_dir / lesson_value).resolve()
        if lesson_path.parent != lessons_dir.resolve():
            continue
        if not lesson_path.is_file():
            continue
        parser = validate_html_file(
            lesson_path,
            expected_locale=expected_locale,
            expected_stylesheet="../assets/course.css",
            expected_script="../assets/course.js",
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
        validate_lesson_readability(lesson_path, text, parser, errors)

    if lessons_dir.is_dir():
        registered = {
            (course_dir / node["lesson"]).resolve()
            for node in nodes
            if node["lesson"] not in {"-", "—", ""}
            and (course_dir / node["lesson"]).resolve().parent
            == lessons_dir.resolve()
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

    init_parser = subparsers.add_parser(
        "init", help="创建课程目录并复制锁定的样式与交互脚本"
    )
    init_parser.add_argument("course_dir", type=Path)
    init_parser.add_argument(
        "--refresh-style",
        action="store_true",
        help="备份并替换已有的不同课程资源",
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
