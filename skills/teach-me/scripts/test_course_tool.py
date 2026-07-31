#!/usr/bin/env python3
"""course_tool 的课程状态、依赖和可读性回归测试。"""

from __future__ import annotations

import io
import sys
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import course_tool


def parsed(html: str) -> course_tool.CourseHTMLParser:
    parser = course_tool.CourseHTMLParser()
    parser.feed(html)
    return parser


def course_markdown(
    *,
    interaction_state: str = "teaching",
    current_node: str = "n02-mechanism",
    pending_node: str = "null",
    pending_prompt: str = "null",
    pending_type: str | None = None,
    pending_text: str = "先看完这一小段；看完回复继续，有疑问直接问。",
    target_evidence: str = "-",
    dependencies: tuple[str, str, str] = (
        "-",
        "n01-foundation",
        "n02-mechanism",
    ),
    include_application: bool = True,
) -> str:
    application_row = (
        "| n01-foundation | application | 能在新场景中完成任务 | sound "
        "| 2026-07-31 | 2026-08-07 |\n"
        if include_application
        else ""
    )
    pending_section = "无"
    if pending_prompt != "null":
        pending_section = f"""- ID：{pending_prompt}
- 类型：{pending_type or "readiness"}
- 提示：{pending_text}
- 目标证据：{target_evidence}"""
    return f"""---
locale: zh-CN
current_node: {current_node}
interaction_state: {interaction_state}
pending_node: {pending_node}
pending_prompt: {pending_prompt}
---

# 课程：测试课程

## 学习任务
能在真实情境中解释并应用三个相互依赖的概念。

## 开课摸底
- 学习情境：用于解决一个真实测试任务
- 可观察终点：独立完成测试任务并解释原因
- 路线约束：无
- 情境问题与回答：由初始请求提供
- 能力样本：解释一个最小例子会发生什么
- 样本回答与证据：学习者给出可检验解释（demonstrated）
- 个性化决定：从机制节点展开，并使用代码测试作为练习

## 知识地图
| 节点 ID | 节点 | 依赖 | 状态 | 小课 HTML | 证据 |
|---|---|---|---|---|---|
| n01-foundation | 解释基础机制 | {dependencies[0]} | `can-apply` | lessons/0001-foundation.html | 三个 sound 维度 |
| n02-mechanism | 预测机制变化 | {dependencies[1]} | `planned` | - | - |
| n03-application | 应用完整机制 | {dependencies[2]} | `planned` | - | - |

当前位置：{current_node} — 继续当前课程状态

## 概念证据
| 节点 ID | 维度 | 证据 | 质量 | 展示日期 | 建议复习 |
|---|---|---|---|---|---|
| n01-foundation | mechanism | 能解释关键因果 | sound | 2026-07-31 | 2026-08-07 |
| n01-foundation | prediction | 能预测条件变化 | sound | 2026-07-31 | 2026-08-07 |
{application_row}
## 待处理交互
{pending_section}

## 下一步
根据 interaction_state 决定继续教学或等待选择。
"""


def overview_html(
    *,
    current_node: str = "n02-mechanism",
    interaction_state: str = "teaching",
    pending_node: str = "",
) -> str:
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="teach-me-template" content="2.3.0">
  <link rel="stylesheet" href="assets/course.css">
  <title>测试课程｜课程全览</title>
</head>
<body data-current-node="{current_node}" data-course-progress="25"
  data-interaction-state="{interaction_state}" data-pending-node="{pending_node}">
  <main>
    <ol>
      <li data-node-id="n01-foundation"><span>会应用 · 75%</span></li>
      <li data-node-id="n02-mechanism"><span>尚未学习 · 0%</span></li>
      <li data-node-id="n03-application"><span>尚未学习 · 0%</span></li>
    </ol>
  </main>
</body>
</html>
"""


def lesson_html() -> str:
    return """<!doctype html>
<html lang="zh-CN">
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="teach-me-template" content="2.3.0">
  <link rel="stylesheet" href="../assets/course.css">
  <title>基础机制｜测试课程</title>
</head>
<body data-node-id="n01-foundation" data-state="can-apply"
  data-progress="75" data-source-mode="general" data-visual-type="none">
  <main id="小课正文">
    <p>会应用 · 75%</p>
    <div class="plain-first"><p>学习者能解释机制，并把它用于新任务。</p></div>
  </main>
  <script src="../assets/course.js" defer></script>
</body>
</html>
"""


class ReadabilityValidationTests(unittest.TestCase):
    def test_accepts_plain_first_and_collapsed_source_evidence(self) -> None:
        html = """
        <body data-source-mode="code" data-visual-type="flow">
          <main id="小课正文">
            <div class="plain-first">
              <p>运行控制器准备好材料，执行一步，再判断是否继续。</p>
            </div>
            <p class="visual-intro"><strong>看图提示：</strong>先看中间的判断。</p>
            <figure class="visual-explainer" data-visual-kind="flow">
              <figcaption>系统如何决定下一步</figcaption>
              <ol class="visual-flow"><li>准备</li><li>判断</li><li>执行</li></ol>
            </figure>
            <p class="visual-takeaway"><strong>读图重点：</strong>每轮都会重新判断。</p>
            <p>先把不同来源的结果整理成统一格式。源码把这一步叫作
            <span class="explained-term" data-plain="整理成统一格式">归一化</span>；
            后续提到归一化都指同一个动作。</p>
            <div class="step-flow">
              <article>
                <h3>控制器准备本轮材料</h3>
                <p>它把模型、工具和消息放到一起，让下一步只关注执行。</p>
                <details class="source-detail">
                  <summary>查看源码位置与原名</summary>
                  <p><code>preparedCall</code> 位于 <code>agent-engine.ts:3753</code>。</p>
                </details>
              </article>
            </div>
          </main>
        </body>
        """
        errors: list[str] = []

        course_tool.validate_lesson_readability(
            Path("good.html"), html, parsed(html), errors
        )

        self.assertEqual([], errors)

    def test_rejects_source_index_written_as_teaching(self) -> None:
        html = """
        <body data-source-mode="code" data-visual-type="none">
          <main id="小课正文">
            <div class="step-flow">
              <article>
                <h3>harness for loop 跑 streamText</h3>
                <p><code>agent-engine.ts:3753</code> 装配
                <code>preparedCall</code>，再用后置谓词归一化外溢结果。</p>
              </article>
              <article><h3>系统判断是否继续</h3><p>继续处理结果。</p></article>
              <article><h3>系统返回最终结果</h3><p>把结果交给调用者。</p></article>
            </div>
          </main>
        </body>
        """
        errors: list[str] = []

        course_tool.validate_lesson_readability(
            Path("bad.html"), html, parsed(html), errors
        )
        joined = "\n".join(errors)

        self.assertIn("缺少 .plain-first", joined)
        self.assertIn("缺少 .source-detail", joined)
        self.assertIn("步骤标题应写成中文动作句", joined)
        self.assertIn("主叙事含源码行号", joined)
        self.assertIn("不能使用 data-visual-type='none'", joined)
        self.assertIn("“归一化”", joined)
        self.assertIn("“谓词”", joined)
        self.assertIn("“外溢”", joined)
        self.assertIn("“装配”", joined)

    def test_accepts_accessible_interactive_visual(self) -> None:
        html = """
        <body data-source-mode="general" data-visual-type="interactive">
          <main id="小课正文">
            <div class="plain-first">
              <p>改变请求条件，就能看到系统为何继续或停止。</p>
            </div>
            <p class="visual-intro"><strong>看图提示：</strong>选择一个条件。</p>
            <figure class="visual-explainer visual-stepper"
              data-visual-kind="interactive" data-visual-stepper>
              <figcaption>不同条件带来不同结果</figcaption>
              <button type="button" data-visual-step="允许">允许</button>
              <button type="button" data-visual-step="拒绝">拒绝</button>
              <div data-visual-panel="允许">系统继续执行。</div>
              <div data-visual-panel="拒绝">系统停止执行。</div>
            </figure>
            <p class="visual-takeaway"><strong>读图重点：</strong>条件决定路径。</p>
          </main>
        </body>
        """
        errors: list[str] = []

        course_tool.validate_lesson_readability(
            Path("interactive.html"), html, parsed(html), errors
        )

        self.assertEqual([], errors)


class LessonTimingTests(unittest.TestCase):
    def test_only_mastery_states_require_a_lesson(self) -> None:
        self.assertFalse(course_tool.lesson_required_for_state("planned"))
        self.assertFalse(course_tool.lesson_required_for_state("introduced"))
        self.assertTrue(course_tool.lesson_required_for_state("can-explain"))
        self.assertTrue(course_tool.lesson_required_for_state("can-apply"))
        self.assertTrue(course_tool.lesson_required_for_state("durable"))

    def test_allows_introduced_node_without_a_lesson(self) -> None:
        errors: list[str] = []

        course_tool.validate_node_lesson_paths(
            Path("."),
            Path("course.md"),
            [
                {
                    "id": "n01",
                    "state": "introduced",
                    "lesson": "-",
                }
            ],
            errors,
        )

        self.assertEqual([], errors)

    def test_requires_lesson_after_explanation_gate(self) -> None:
        errors: list[str] = []

        course_tool.validate_node_lesson_paths(
            Path("."),
            Path("course.md"),
            [
                {
                    "id": "n01",
                    "state": "can-explain",
                    "lesson": "-",
                }
            ],
            errors,
        )

        self.assertEqual(1, len(errors))
        self.assertIn("没有阶段性小课", errors[0])


class CourseValidationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp_dir = tempfile.TemporaryDirectory()
        self.course_dir = Path(self.temp_dir.name)
        with redirect_stdout(io.StringIO()):
            result = course_tool.init_course(self.course_dir, False)
        self.assertEqual(0, result)
        (self.course_dir / "course.md").write_text(
            course_markdown(),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(),
            encoding="utf-8",
        )
        (self.course_dir / "lessons" / "0001-foundation.html").write_text(
            lesson_html(),
            encoding="utf-8",
        )

    def tearDown(self) -> None:
        self.temp_dir.cleanup()

    def validate(self) -> tuple[int, str]:
        output = io.StringIO()
        with redirect_stdout(output), redirect_stderr(output):
            result = course_tool.validate_course(self.course_dir, "zh-CN")
        return result, output.getvalue()

    def test_accepts_planned_current_node_before_first_lesson(self) -> None:
        result, output = self.validate()

        self.assertEqual(0, result, output)

    def test_accepts_persisted_section_gate(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(
                interaction_state="awaiting-section-choice",
                current_node="n01-foundation",
                pending_node="n02-mechanism",
                pending_prompt="section-n01-foundation-001",
                pending_type="section-choice",
                pending_text="这一节还有疑问吗？没有的话继续下一节。",
            ),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(
                current_node="n01-foundation",
                interaction_state="awaiting-section-choice",
                pending_node="n02-mechanism",
            ),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(0, result, output)

    def test_accepts_persisted_readiness_gate(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(
                interaction_state="awaiting-ready",
                pending_prompt="ready-n02-mechanism-001",
                pending_type="readiness",
            ),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(interaction_state="awaiting-ready"),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(0, result, output)

    def test_accepts_persisted_capability_question(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(
                interaction_state="awaiting-answer",
                pending_prompt="q-n02-mechanism-001",
                pending_type="capability-question",
                pending_text="如果输入条件改变，系统下一步会怎样？为什么？",
                target_evidence="prediction",
            ),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(interaction_state="awaiting-answer"),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(0, result, output)

    def test_rejects_awaiting_answer_without_pending_prompt(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(interaction_state="awaiting-answer"),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(interaction_state="awaiting-answer"),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("awaiting-answer 必须提供 pending_prompt", output)

    def test_rejects_missing_pending_prompt_frontmatter(self) -> None:
        text = course_markdown().replace("pending_prompt: null\n", "")
        (self.course_dir / "course.md").write_text(text, encoding="utf-8")

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("frontmatter 缺少 pending_prompt", output)

    def test_rejects_missing_pending_interaction_section(self) -> None:
        text = course_markdown().replace(
            "## 待处理交互\n无\n\n",
            "",
        )
        (self.course_dir / "course.md").write_text(text, encoding="utf-8")

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("缺少“待处理交互”章节", output)

    def test_rejects_closed_prompt_with_leftover_interaction(self) -> None:
        text = course_markdown().replace(
            "## 待处理交互\n无",
            """## 待处理交互
- 类型：readiness
- 提示：先看完再继续。""",
        )
        (self.course_dir / "course.md").write_text(text, encoding="utf-8")

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn(
            "pending_prompt 为空，但“待处理交互”仍有未关闭的提示",
            output,
        )

    def test_rejects_capability_question_without_target_evidence(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(
                interaction_state="awaiting-answer",
                pending_prompt="q-n02-mechanism-001",
                pending_type="capability-question",
            ),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(interaction_state="awaiting-answer"),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn(
            "capability-question 缺少有效的“目标证据”",
            output,
        )

    def test_rejects_readiness_gate_with_question_type(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(
                interaction_state="awaiting-ready",
                pending_prompt="ready-n02-mechanism-001",
                pending_type="capability-question",
                target_evidence="prediction",
            ),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(interaction_state="awaiting-ready"),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn(
            "awaiting-ready 要求待处理交互类型为 readiness",
            output,
        )

    def test_rejects_can_apply_without_application_evidence(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(include_application=False),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("缺少 application/transfer 的 sound 证据", output)

    def test_rejects_missing_intake_decision(self) -> None:
        text = course_markdown().replace(
            "- 个性化决定：从机制节点展开，并使用代码测试作为练习\n",
            "",
        )
        (self.course_dir / "course.md").write_text(text, encoding="utf-8")

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("开课摸底缺少有效的“个性化决定”", output)

    def test_rejects_dependency_cycle(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(
                dependencies=(
                    "n03-application",
                    "n01-foundation",
                    "n02-mechanism",
                )
            ),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("知识地图依赖成环", output)

    def test_rejects_duplicate_node_ids(self) -> None:
        text = course_markdown().replace(
            "| n03-application | 应用完整机制",
            "| n02-mechanism | 应用完整机制",
        )
        (self.course_dir / "course.md").write_text(text, encoding="utf-8")

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("节点 ID 重复：n02-mechanism", output)

    def test_rejects_gate_without_pending_node(self) -> None:
        (self.course_dir / "course.md").write_text(
            course_markdown(
                interaction_state="awaiting-section-choice",
                current_node="n01-foundation",
                pending_prompt="section-n01-foundation-001",
                pending_type="section-choice",
                pending_text="这一节还有疑问吗？没有的话继续下一节。",
            ),
            encoding="utf-8",
        )
        (self.course_dir / "overview.html").write_text(
            overview_html(
                current_node="n01-foundation",
                interaction_state="awaiting-section-choice",
            ),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn(
            "awaiting-section-choice 必须提供 pending_node",
            output,
        )

    def test_rejects_overview_interaction_state_drift(self) -> None:
        (self.course_dir / "overview.html").write_text(
            overview_html(interaction_state="paused"),
            encoding="utf-8",
        )

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn(
            "data-interaction-state 与 course.md 的 interaction_state 不一致",
            output,
        )

    def test_rejects_lesson_path_outside_lessons_directory(self) -> None:
        text = course_markdown().replace(
            "lessons/0001-foundation.html",
            "../0001-foundation.html",
        )
        (self.course_dir / "course.md").write_text(text, encoding="utf-8")

        result, output = self.validate()

        self.assertEqual(1, result)
        self.assertIn("小课路径必须直接位于 lessons/", output)

    def test_init_copies_current_courseware_version(self) -> None:
        self.assertIn(
            "teach-me-courseware: 2.3.0",
            (self.course_dir / "assets" / "course.css").read_text(
                encoding="utf-8"
            ),
        )
        self.assertIn(
            "teach-me-courseware: 2.3.0",
            (self.course_dir / "assets" / "course.js").read_text(
                encoding="utf-8"
            ),
        )


class PackageBoundaryTests(unittest.TestCase):
    def test_skill_root_does_not_bundle_learner_profile(self) -> None:
        self.assertFalse(
            (course_tool.SKILL_ROOT / "learner-profile.md").exists(),
            "学习画像必须保存在课程工作区，不能打包进 Skill",
        )


if __name__ == "__main__":
    unittest.main()
