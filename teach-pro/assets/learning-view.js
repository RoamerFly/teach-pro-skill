// Each figure also reads in order with scripting disabled and in print.
for (const view of document.querySelectorAll("figure.learning-view")) {
  if (view.dataset.model || view.querySelector(".view-controls")) continue;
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

// V2 uses the existing per-instance lifecycle, including cleanup and optional exploration storage.
if (window.TeachInteractive) TeachInteractive.register("scene", (root, c) => {
  const model = JSON.parse(root.dataset.model);
  const live = c.find('[data-scene-frame="live"]');
  const examples = [...root.querySelectorAll('[data-scene-frame="example"]')];
  const title = live.querySelector("h4");
  const originalTitle = title.textContent;
  const initial = Object.fromEntries(Object.entries(model.inputs).map(([k, v]) => [k, v.initial]));
  const fmt = n => Number(n.toFixed(6)).toString();
  const arithmetic = {"+": (a,b)=>a+b, "-": (a,b)=>a-b, "*": (a,b)=>a*b, "/": (a,b)=>a/b,
    min:Math.min, max:Math.max, abs:Math.abs, sqrt:Math.sqrt, eq:(a,b)=>Number(a===b), lt:(a,b)=>Number(a<b)};
  function calc(expr, values) {
    if (typeof expr === "string") return values[expr];
    if (typeof expr === "number") return expr;
    const [op, ...args] = expr;
    const n = op === "if" ? calc(calc(args[0],values) ? args[1] : args[2], values)
      : arithmetic[op](...args.map(e=>calc(e,values)));
    if (!Number.isFinite(n) || Math.abs(n)>1e12) throw Error("该条件下算式没有有限结果，请调整输入。");
    return n;
  }
  const describe = (t,v) => t.replace(/\{([a-z][a-z0-9_]*)\}/g, (_,k)=>fmt(v[k]));
  const bindings = [...live.querySelectorAll("[data-draw]")].map(node=>[node,JSON.parse(node.dataset.draw)]);
  const group = document.createElement("div");
  group.className = "scene-controls";
  const widgets = new Map();
  let inputs = {...initial}, active = 0, playing = null;
  const restored = c.restored;
  if (restored && Object.keys(initial).every(k => {
    const n = restored[k], cfg = model.inputs[k];
    if (!Number.isFinite(n)) return false;
    if (cfg.kind === "toggle") return n === 0 || n === 1;
    if (cfg.kind === "choice") return cfg.options.some(o => o.value === n);
    const ticks = (n-cfg.min)/cfg.step;
    return n>=cfg.min && n<=cfg.max && Math.abs(ticks-Math.round(ticks))<1e-7;
  })) {
    inputs = Object.fromEntries(Object.keys(initial).map(k=>[k,restored[k]]));
    active = -1;
  }
  const presets = [{label:originalTitle,values:{}}, ...model.presets];
  const controls = [];
  function stop() {
    clearInterval(playing); playing = null;
    if (playButton) { playButton.textContent = "播放步骤"; playButton.setAttribute("aria-pressed","false"); }
  }
  function render(save = true) {
    const values = {...inputs};
    for (const [k,nodes] of widgets) for (const el of nodes) {
      if (el.type === "checkbox") el.checked = Boolean(inputs[k]); else el.value = inputs[k];
    }
    for (const [index,b] of controls.entries()) b.setAttribute("aria-pressed",String(index+1===active));
    if (previous) previous.disabled = active <= 0;
    if (next) next.disabled = active >= presets.length-1;
    title.textContent = active >= 0 ? presets[active].label : "当前条件";
    try {
      for (const k of model.order) values[k] = calc(model.derived[k],values);
      const updates = [];
      for (const [node,bind] of bindings) for (const [attr,e] of Object.entries(bind)) {
        let value;
        if (attr === "text") value = describe(e,values);
        else if (attr === "visibility") value = calc(e,values) ? "visible" : "hidden";
        else if (attr === "points") value = e.map(pair=>pair.map(n=>fmt(calc(n,values))).join(",")).join(" ");
        else if (attr === "d") value = e.map(([op,...coords])=>op+" "+coords.map(n=>fmt(calc(n,values))).join(" ")).join(" ");
        else {
          const n = calc(e,values);
          if (["width","height","r"].includes(attr) && n<0) throw Error("该输入产生了负尺寸，请调整条件。");
          value = fmt(n);
        }
        updates.push([node,attr,value]);
      }
      for (const [node,attr,value] of updates) {
        if (attr==="text") node.textContent=value; else node.setAttribute(attr,value);
      }
      const out = live.querySelector("[data-template]");
      out.textContent = describe(out.dataset.template,values);
      for (const svg of live.querySelectorAll("svg")) {
        let desc = svg.querySelector("desc");
        if (!desc) {
          desc = document.createElementNS("http://www.w3.org/2000/svg", "desc");
          svg.prepend(desc);
        }
        const labels = [...svg.querySelectorAll("text")].filter(node => node.getAttribute("visibility") !== "hidden");
        desc.textContent = desc.hasAttribute("data-description")
          ? describe(desc.dataset.description, values)
          : [...new Set(labels.map(node => node.textContent))].join(" · ") || out.textContent;
      }
      live.hidden = false;
      c.find("[data-interactive-error]").hidden = true;
      if (save) c.remember(inputs);
    } catch(error) {
      live.hidden = true;
      stop();
      const message = c.find("[data-interactive-error]");
      message.hidden = false; message.textContent = error.message; message.setAttribute("role","status");
    }
  }
  function choose(i) {
    active = i;
    inputs = {...initial,...presets[i].values};
    render();
  }
  function button(parent, label, action) {
    const b=document.createElement("button");
    b.type="button"; b.textContent=label; parent.append(b); c.listen(b,"click",action); return b;
  }
  function setInput(k, n) {
    const cfg=model.inputs[k];
    if (!Number.isFinite(n)) return;
    if (cfg.kind==="range") {
      n=cfg.min+Math.round((Math.min(cfg.max,Math.max(cfg.min,n))-cfg.min)/cfg.step)*cfg.step;
      n=Math.min(cfg.max,Number(n.toPrecision(14)));
    }
    stop(); active=-1; inputs[k]=n; render();
  }
  for (const [k,cfg] of Object.entries(model.inputs)) {
    const row=document.createElement("div");
    row.className="scene-input";
    const label=document.createElement("label");
    label.textContent=cfg.label+(cfg.unit ? "（"+cfg.unit+"）" : "");
    const el=document.createElement(cfg.kind==="choice" ? "select":"input");
    el.id=root.id+"-field-"+k; label.htmlFor=el.id;
    row.append(label,el); group.append(row); widgets.set(k,[el]);
    if(cfg.kind==="range") {
      el.type="range";
      const field=document.createElement("input"); field.type="number";
      for(const input of [el,field]) for(const attr of ["min","max","step"]) input[attr]=cfg[attr];
      field.setAttribute("aria-label",label.textContent+"，数值"); row.append(field);
      const bounds=document.createElement("small");
      bounds.textContent=cfg.min+" – "+cfg.max+(cfg.unit ? " "+cfg.unit : "");
      row.append(bounds);
      widgets.get(k).push(field);
      c.listen(field,"change",()=>{if(field.value==="") render(); else setInput(k,field.valueAsNumber);});
    } else if(cfg.kind==="toggle") el.type="checkbox";
    else for(const item of cfg.options) el.add(new Option(item.label,item.value));
    c.listen(el,"input",()=>setInput(k,cfg.kind==="toggle"?Number(el.checked):Number(el.value)));
  }
  const actions=document.createElement("div"); actions.className="scene-actions"; group.append(actions);
  let previous, next, playButton;
  if (model.presets.length) {
    for (const [i,preset] of model.presets.entries()) controls.push(button(actions,preset.label,()=>{stop();choose(i+1);}));
    if (model.presets.length>1) {
      previous=button(actions,"上一步",()=>{stop();choose(Math.max(0,active-1));});
      next=button(actions,"下一步",()=>{stop();choose(Math.min(presets.length-1,active+1));});
      playButton=button(actions,"播放步骤",()=>{
        if (playing) return stop();
        if (active===presets.length-1) choose(0);
        playing=setInterval(()=>{choose(active+1);if(active===presets.length-1) stop();},1800);
        playButton.textContent="暂停"; playButton.setAttribute("aria-pressed","true");
      });
    }
  }
  button(actions,"复位",()=>{
    stop();choose(0);
    if (!live.hidden) document.dispatchEvent(new CustomEvent('teach:notice', {detail:{text:'已恢复初始视图'}}));
  });
  live.after(group); examples.forEach(el=>el.hidden=true);
  c.cleanup(()=>{stop();inputs={...initial};active=0;render(false);group.remove();examples.forEach(el=>el.hidden=false);});
  render();
});
