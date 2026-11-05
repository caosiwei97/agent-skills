/**
 * @title 发布与授权
 * @group 一致性
 * @description 解释两个关联动作为什么必须一起生效。
 */
import assert from "node:assert/strict";
import { simulate } from "../lib/engine.mjs";

const cases = [
  { label: "正常提交", input: {"grant":"allow"}, expected: "published" },
  { label: "授权失败", input: {"grant":"deny"}, expected: "candidate" },
];

for (const c of cases) {
  const r = simulate("01-atomic-change", c.input);
  assert.equal(r.outcome, c.expected, c.label);
  assert.ok(r.events.length > 0, c.label + ': events');
  assert.ok(r.checks.length > 0, c.label + ': checks');
  for (const check of r.checks) assert.equal(check.pass, true, check.name);
  console.log(JSON.stringify({ case: c.label, input: c.input, result: r }, null, 2));
}
