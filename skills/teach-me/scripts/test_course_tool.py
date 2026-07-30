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
        <body data-source-mode="code">
          <main id="小课正文">
            <div class="plain-first">
              <p>运行控制器准备好材料，执行一步，再判断是否继续。</p>
            </div>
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
        <body data-source-mode="code">
          <main id="小课正文">
            <div class="step-flow">
              <article>
                <h3>harness for loop 跑 streamText</h3>
                <p><code>agent-engine.ts:3753</code> 装配
                <code>preparedCall</code>，再用后置谓词归一化外溢结果。</p>
              </article>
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
        self.assertIn("“归一化”", joined)
        self.assertIn("“谓词”", joined)
        self.assertIn("“外溢”", joined)
        self.assertIn("“装配”", joined)


if __name__ == "__main__":
    unittest.main()
