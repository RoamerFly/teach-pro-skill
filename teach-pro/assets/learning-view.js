// Each figure also reads in order with scripting disabled and in print.
for (const view of document.querySelectorAll("figure.learning-view")) {
  if (view.querySelector(".view-controls")) continue;
  const states = Array.from(view.querySelectorAll(":scope > [data-view-state]"));
  if (states.length < 2) continue;
  const controls = document.createElement("div");
  controls.className = "view-controls";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", view.querySelector("figcaption").textContent);
  const buttons = states.map((state, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = state.querySelector("h4").textContent;
    state.id = view.id + "-state-" + index;
    button.setAttribute("aria-controls", state.id);
    button.addEventListener("click", () => select(index));
    controls.append(button);
    return button;
  });
  function select(active) {
    states.forEach((state, index) => {
      state.hidden = index !== active;
      buttons[index].setAttribute("aria-pressed", String(index === active));
    });
  }
  view.querySelector("figcaption").after(controls);
  select(0);
}
