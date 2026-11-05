const node = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const json = (value) => JSON.stringify(value, null, 2);
const app = document.querySelector("#app");
let lesson = null,
  tab = "理解与实验",
  result = null,
  position = 0,
  input = {};
function selectLesson(id) {
  lesson = COURSE.lessons.find((x) => x.id === id) || null;
  tab = "理解与实验";
  resetState();
  render();
  const title = document.querySelector("main h1");
  if (title) {
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
  scrollTo(0, 0);
}
function resetState() {
  result = null;
  position = 0;
  input = Object.fromEntries(
    (lesson?.inputs || []).map((x) => [x.key, x.options[0].value]),
  );
}
function navigate(id) {
  if (STANDALONE) {
    selectLesson(id);
    return;
  }
  location.hash = id || "map";
}
function button(text, action, cls) {
  const b = node("button", text, cls);
  b.type = "button";
  b.dataset.focusKey = "button:" + text;
  b.onclick = action;
  return b;
}
function section(parent, title, body) {
  parent.append(node("h2", title), node("p", body));
}
function code(parent, title, value) {
  parent.append(
    node("h3", title),
    node("pre", typeof value === "string" ? value : json(value)),
  );
}
function render() {
  const focusKey = document.activeElement?.dataset?.focusKey;
  const restoreFocus = () => {
    if (focusKey) {
      const next = [...app.querySelectorAll("[data-focus-key]")].find(
        (e) => e.dataset.focusKey === focusKey,
      );
      next?.focus({ preventScroll: true });
    }
  };
  app.replaceChildren();
  const head = node("header");
  head.append(
    button(COURSE.title, () => navigate(null)),
    node("span", COURSE.status),
  );
  app.append(head);
  const layout = node("div", undefined, "layout");
  app.append(layout);
  if (!STANDALONE) {
    const nav = node("nav", undefined, "sidebar");
    nav.setAttribute("aria-label", "课程目录");
    nav.append(
      button("课程全貌", () => navigate(null)),
      node("p", "按顺序学习，也可从具体问题进入。"),
    );
    COURSE.lessons.forEach((l, i) => {
      const b = button(
        i + 1 + ". " + l.title,
        () => navigate(l.id),
        "lesson-link",
      );
      b.append(node("small", l.group));
      if (l === lesson) b.setAttribute("aria-current", "page");
      nav.append(b);
    });
    layout.append(nav);
  } else layout.style.gridTemplateColumns = "1fr";
  const main = node("main", undefined, "content");
  layout.append(main);
  if (!lesson) {
    renderMap(main);
    restoreFocus();
    return;
  }
  main.append(
    node("h1", lesson.title),
    node("p", lesson.question, "question"),
    node("p", lesson.goal, "muted"),
  );
  if (lesson.prerequisites.length) {
    const p = node("p", "先理解：", "muted");
    lesson.prerequisites.forEach((id) => {
      const l = COURSE.lessons.find((x) => x.id === id);
      if (l) p.append(button(l.title, () => navigate(id)));
    });
    main.append(p);
  }
  const tabs = node("div", undefined, "tabs");
  tabs.setAttribute("aria-label", "教学视图");
  ["理解与实验", "流程与数据", "接口与依据", "代码与导出"].forEach((t) => {
    const b = button(t, () => {
      tab = t;
      render();
    });
    b.setAttribute("aria-pressed", String(t === tab));
    tabs.append(b);
  });
  main.append(tabs);
  if (tab === "理解与实验") renderExperiment(main);
  if (tab === "流程与数据") renderGraph(main);
  if (tab === "接口与依据") renderSources(main);
  if (tab === "代码与导出") renderExports(main);
  if (!STANDALONE) {
    const i = COURSE.lessons.indexOf(lesson),
      pager = node("div", undefined, "pager");
    if (i > 0)
      pager.append(
        button("上一课：" + COURSE.lessons[i - 1].title, () =>
          navigate(COURSE.lessons[i - 1].id),
        ),
      );
    if (i < COURSE.lessons.length - 1)
      pager.append(
        button("下一课：" + COURSE.lessons[i + 1].title, () =>
          navigate(COURSE.lessons[i + 1].id),
        ),
      );
    main.append(pager);
  }
  restoreFocus();
}
function renderMap(main) {
  main.append(
    node("h1", COURSE.title),
    node("p", COURSE.description, "question"),
    node("p", COURSE.limitations, "muted"),
  );
  const list = node("ol", undefined, "map-list");
  COURSE.lessons.forEach((l, i) => {
    const li = node("li");
    li.append(
      button(i + 1 + ". " + l.title, () => navigate(l.id)),
      node("p", l.question),
      node("small", l.goal, "muted"),
    );
    list.append(li);
  });
  main.append(list);
}
function execute(all) {
  try {
    if (!result) result = simulate(lesson.id, input);
    position = all
      ? result.events.length
      : Math.min(position + 1, result.events.length);
    render();
  } catch (error) {
    const p = node("p", "模拟无法运行：" + error.message);
    p.setAttribute("role", "alert");
    document.querySelector("main").append(p);
  }
}
function renderExperiment(main) {
  section(main, "从这个场景开始", lesson.story);
  const box = node("div", undefined, "workbench"),
    controls = node("div", undefined, "controls"),
    out = node("div", undefined, "result");
  box.append(controls, out);
  main.append(box);
  controls.append(node("h3", "先改变一个条件"));
  lesson.inputs.forEach((field) => {
    const label = node("label", field.label),
      select = node("select");
    select.name = field.key;
    select.dataset.focusKey = "input:" + field.key;
    field.options.forEach((o) => {
      const opt = node("option", o.label);
      opt.value = o.value;
      select.append(opt);
    });
    select.value = input[field.key];
    select.onchange = () => {
      input[field.key] = select.value;
      result = null;
      position = 0;
      render();
    };
    label.append(select);
    controls.append(label);
  });
  const actions = node("div", undefined, "actions");
  actions.append(
    button("下一步", () => execute(false), "primary"),
    button("运行全部", () => execute(true)),
    button("重置实验", () => {
      resetState();
      render();
    }),
  );
  controls.append(
    actions,
    node("p", "先预测结果，再逐步执行。切换条件会清除上一次结果。", "muted"),
  );
  const status = node(
    "p",
    result
      ? position === result.events.length
        ? result.summary
        : "已执行 " + position + " / " + result.events.length + " 步"
      : "尚未执行。当前正式状态还没有改变。",
  );
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  out.append(status);
  renderMechanism(out);
  if (result) {
    result.events.slice(0, position).forEach((event, i) => {
      const wrap = node("article", undefined, "event");
      wrap.append(
        node("h3", i + 1 + ". " + event.title),
        node("p", event.detail),
      );
      const changes = Object.keys({ ...event.before, ...event.after }).filter(
        (k) => json(event.before[k]) !== json(event.after[k]),
      );
      const delta = node(
        "p",
        changes.length
          ? changes
              .map(
                (k) =>
                  k +
                  "：" +
                  json(event.before[k]) +
                  " → " +
                  json(event.after[k]),
              )
              .join("；")
          : "本步只检查条件，业务状态未改变。",
        "state-delta",
      );
      wrap.append(delta);
      const details = node("details");
      details.append(node("summary", "查看完整执行前后状态"));
      const state = node("div", undefined, "state-change");
      ["before", "after"].forEach((key) => {
        const col = node("div");
        col.append(
          node("small", key === "before" ? "执行前" : "执行后"),
          node("pre", json(event[key])),
        );
        state.append(col);
      });
      details.append(state);
      wrap.append(details);
      out.append(wrap);
    });
    if (position === result.events.length) {
      result.checks.forEach((c) =>
        out.append(node("p", (c.pass ? "通过：" : "失败：") + c.name, "check")),
      );
    }
  }
  const explain = node("div", undefined, "explanation");
  section(explain, "为什么会这样", lesson.mechanism);
  section(explain, "用一个例子记住它", lesson.workedExample);
  section(explain, "这个实验没有证明什么", lesson.limitations);
  main.append(explain);
  renderQuiz(main);
}
function renderMechanism(parent) {
  if (!lesson.visual) return;
  const current =
    result && position
      ? result.events[position - 1].after
      : simulate(lesson.id, input).events[0].before;
  const board = node("section", undefined, "mechanism-board");
  board.setAttribute("aria-label", "业务状态关系");
  board.append(
    node("h3", lesson.visual.title),
    node("p", lesson.visual.note, "muted"),
  );
  if (lesson.visual.compare) {
    const lanes = node("div", undefined, "mechanism-lanes");
    for (const variant of lesson.visual.compare) {
      const r = simulate(lesson.id, { ...input, ...variant.input });
      const lane = node("div", undefined, "mechanism-lane");
      lane.append(node("h3", variant.title));
      if (result && position === result.events.length) {
        lane.append(node("p", r.summary, "state-delta"));
        for (const key of variant.keys)
          lane.append(node("p", key + "：" + json(r.state[key])));
      } else lane.append(node("p", variant.explanation));
      lanes.append(lane);
    }
    board.append(lanes);
  } else {
    const lanes = node("div", undefined, "mechanism-lanes");
    for (const group of lesson.visual.groups) {
      const lane = node(
        "div",
        undefined,
        "mechanism-lane" + (group.commit ? " commit-boundary" : ""),
      );
      lane.append(node("h3", group.title));
      for (const field of group.fields) {
        const item = node("div", undefined, "mechanism-object");
        item.append(
          node("strong", field.label),
          node("code", json(current[field.key]) ?? "尚未建立"),
        );
        lane.append(item);
      }
      lanes.append(lane);
    }
    board.append(lanes);
  }
  parent.append(board);
}
function renderQuiz(main) {
  const quiz = node("section", undefined, "quiz");
  quiz.append(
    node("h2", "换个情况，你怎么判断？"),
    node("p", lesson.quiz.question),
  );
  const feedback = node("p", "选择后会解释理由。", "feedback");
  feedback.setAttribute("role", "status");
  lesson.quiz.choices.forEach((choice, i) =>
    quiz.append(
      button(choice, () => {
        feedback.textContent =
          (i === lesson.quiz.correct ? "判断正确。" : "再想一步。") +
          lesson.quiz.feedback[i];
      }),
    ),
  );
  quiz.append(feedback);
  main.append(quiz);
}
function renderGraph(main) {
  section(main, "先看动作顺序", lesson.mechanism);
  const graph = node("div", undefined, "graph");
  (result ? result.events.map((e) => e.title) : lesson.steps).forEach(
    (step, i) => {
      const n = node(
        "div",
        step,
        "graph-node" + (result && i < position ? " active" : ""),
      );
      n.prepend(node("span", "步骤 " + (i + 1)));
      graph.append(n);
    },
  );
  main.append(graph);
  main.append(node("h2", "涉及的数据实体"));
  lesson.tables.forEach((t) => main.append(node("span", t, "entity")));
  if (lesson.relationships) section(main, "它们如何关联", lesson.relationships);
  main.append(
    node("p", "流程图表达教学步骤。真实约束与事务实现仍须独立验证。", "muted"),
  );
  const map = node("ul");
  [
    ["场景", lesson.story],
    ["关键规则", lesson.mechanism],
    ["条件变化", lesson.workedExample],
    ["数据关系", lesson.relationships || lesson.tables.join(" → ")],
    ["验证边界", lesson.limitations],
  ].forEach(([title, body]) => {
    const li = node("li");
    li.append(node("strong", title), node("p", body));
    map.append(li);
  });
  main.append(node("h2", "本课知识结构"), map);
}
function renderSources(main) {
  section(main, "接口示例", "以下为本课方案示例，请按标注区分提案与现状。");
  main.append(node("p", lesson.api.method + " " + lesson.api.path));
  code(main, "请求示例（合成数据）", lesson.api.request);
  if (lesson.api.requestSpecification)
    code(main, "请求字段规范", lesson.api.requestSpecification);
  code(main, "正常成功返回示例", lesson.api.response);
  for (const example of lesson.api.completeExamples || []) {
    const details = node("details");
    details.append(
      node("summary", example.label),
      node("pre", json(example.value)),
    );
    main.append(details);
  }
  main.append(
    node(
      "p",
      "这是静态 API 规范示例。条件变化的模拟结果请在“理解与实验”中查看。",
      "muted",
    ),
  );
  if (lesson.relationships) section(main, "数据关系", lesson.relationships);
  const sources = node("div", undefined, "sources");
  sources.append(node("h2", "依据与状态"));
  lesson.sources.forEach((s) => {
    sources.append(node("h3", s.label), node("p", s.ref));
  });
  section(sources, "模拟边界", lesson.limitations);
  main.append(sources);
}
function renderExports(main) {
  section(
    main,
    "同一份逻辑，浏览器与 Node 都能运行",
    "当前页面运行的就是共享模拟引擎。命令行会运行本课的全部正常与失败用例，并检查预期结果。",
  );
  code(main, "本课命令", "node cases/" + lesson.id + "/index.mjs");
  if (STANDALONE) {
    main.append(
      node(
        "p",
        "你正在独立 HTML 中，本文件已包含本课数据与执行逻辑，可离线打开。",
      ),
    );
    return;
  }
  const links = node("div", undefined, "actions");
  [
    "knowledge.md",
    "index.mjs",
    "diagram.mmd",
    "mindmap.md",
    "interactive.html",
  ].forEach((name) => {
    const a = node("a", name);
    a.href = "cases/" + lesson.id + "/" + name;
    a.download = name;
    links.append(a);
  });
  main.append(links);
  const d = node("details"),
    s = node("summary", "查看共享模拟逻辑");
  d.append(s, node("pre", simulate.toString()));
  main.append(d);
}
if (!STANDALONE) {
  addEventListener("hashchange", () => selectLesson(location.hash.slice(1)));
  selectLesson(location.hash.slice(1));
} else selectLesson(COURSE.lessons[0].id);
