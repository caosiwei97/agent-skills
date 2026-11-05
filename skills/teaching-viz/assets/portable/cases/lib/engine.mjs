export function simulate(id, input) {
  if (id !== "01-atomic-change") throw new Error("Unknown lesson: " + id);
  if (!["allow", "deny"].includes(input.grant))
    throw new Error("Invalid grant");
  const state = { published: "v1", granted: false, candidate: "v2" };
  const events = [];
  const event = (title, detail, update = {}) => {
    const before = structuredClone(state);
    Object.assign(state, update);
    events.push({ title, detail, before, after: structuredClone(state) });
  };
  event("接受候选", "先保存候选，不修改正式版本。");
  event(
    "检查授权",
    input.grant === "allow" ? "当前主体可以分配给该应用。" : "授权检查拒绝。",
  );
  if (input.grant === "allow")
    event("原子提交", "发布和授权一起生效。", {
      published: "v2",
      granted: true,
    });
  else event("保留原状态", "候选仍在，正式版本和授权不变。");
  return {
    outcome: input.grant === "allow" ? "published" : "candidate",
    summary: state.granted ? "v2 发布并授权。" : "授权失败，正式版本仍为 v1。",
    events,
    state,
    checks: [
      {
        name: "发布与授权保持一致",
        pass: (state.published === "v2") === state.granted,
      },
    ],
  };
}
