#!/usr/bin/env python3
"""course_tool 可读性规则的最小回归测试。"""

from __future__ import annotations

import unittest
from pathlib import Path

import course_tool


def parsed(html: str) -> course_tool.CourseHTMLParser:
    parser = course_tool.CourseHTMLParser()
    parser.feed(html)
    return parser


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


if __name__ == "__main__":
    unittest.main()
