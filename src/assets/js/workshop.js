// Both the highlighted control and the shortcut pass through the simulator's own handlers.
// Only the simulator's observations can earn checks. Rewinding rebuilds from the lab setup.
const Workshop = (() => {
  "use strict";
  const panel = document.getElementById("labRunnerBody");

  function perform() {
    const { target, index, actions } = labRun;
    if (!target || !target.isConnected || target.disabled) return false;
    if (target.type === "range" || target.tagName === "SELECT") {
      target.value = actions[index].split("=")[1];
      const type = target.type === "range" ? "input" : "change";
      target.dispatchEvent(new Event(type, { bubbles: true }));
    } else {
      target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    }
    return labRun.index === index + 1;
  }

  function move(direction) {
    if (!state.showLabRunner || !labRun) return;
    let count = 1;
    if (direction === "back" || direction === "restore") {
      count = Math.max(0, labRun.index - (direction === "back" ? 1 : 0));
      activateWorkshop(state.activeWs, state.activeLabId);
    }
    for (let i = 0; i < count; i++) {
      if (!perform()) break;
    }
    const current = panel.querySelector('[data-loadlab="run"]') ||
      panel.querySelector(".lr-meaning summary");
    panel.scrollTop = 0;
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // Some tab and module changes fit the whole diagram after drawing the lab outline.
  // Re-focus once the layout has settled, without stealing focus from a range control.
  function showTarget() {
    const run = labRun;
    requestAnimationFrame(() => {
      if (run !== labRun || !state.showLabRunner || !run?.target) return;
      if (run.target instanceof SVGElement) locateLabTarget(false);
      else if (window.innerWidth > 900) locateLabTarget(false);
    });
  }

  // Let a learner pan a magnified sheet with a finger as well as a mouse.
  const sheet = document.getElementById("schematic");
  let touch;
  sheet.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" || !event.isPrimary ||
        event.target.closest("[data-hierarchy-divider]")) return;
    touch = { id: event.pointerId, x: event.clientX, y: event.clientY,
      left: state.panX, top: state.panY };
  });
  sheet.addEventListener("pointermove", event => {
    if (touch?.id !== event.pointerId) return;
    const x = event.clientX - touch.x;
    const y = event.clientY - touch.y;
    if (Math.hypot(x, y) < 7) return;
    sheet.setPointerCapture(event.pointerId);
    state.panX = touch.left + x;
    state.panY = touch.top + y;
    applyTransform();
  });
  for (const type of ["pointercancel", "pointerup"]) {
    sheet.addEventListener(type, () => { touch = null; });
  }
  return { move, showTarget };
})();
