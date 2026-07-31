/* teach-me-courseware: 2.3.0 | 离线图解交互，不承载课程知识 */
(() => {
  "use strict";

  const activate = (root, step) => {
    const buttons = root.querySelectorAll("[data-visual-step]");
    const panels = root.querySelectorAll("[data-visual-panel]");

    buttons.forEach((button) => {
      const selected = button.dataset.visualStep === step;
      button.setAttribute("aria-pressed", String(selected));
    });

    panels.forEach((panel) => {
      panel.hidden = panel.dataset.visualPanel !== step;
    });
  };

  document.querySelectorAll("[data-visual-stepper]").forEach((root) => {
    const buttons = [...root.querySelectorAll("[data-visual-step]")];
    const panels = [...root.querySelectorAll("[data-visual-panel]")];
    if (!buttons.length || !panels.length) return;

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        activate(root, button.dataset.visualStep);
      });
    });

    activate(root, buttons[0].dataset.visualStep);
  });
})();
