/* One annotated screen, three complementary perspectives; no model/network calls. */
(function (scope) {
  'use strict';
  if (!scope.document || !scope.TeachInteractive) return;
  scope.TeachInteractive.register('interaction-lens', (root, c) => {
    const notes = {
      ui: ['UI：让入口看得见', '高亮的是输入区、搜索动作与结果层次。文字和控件怎样呈现，影响用户能否找到并看懂入口。'],
      interaction: ['交互设计：让过程接得上', '沿箭头看输入、等待、结果与返回。设计要说明每次操作之后系统怎样变化，以及用户怎样继续。'],
      experience: ['UX：回到人的完整目标', '这个学生希望找到适合零基础的课。入口清晰、结果合适、等待可理解、返回不丢条件，共同影响这次体验。']
    };
    function select(key) {
      if (!notes[key]) return;
      root.dataset.lens = key;
      root.querySelectorAll('[data-lens]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lens === key)));
      c.output('lens-title', notes[key][0]); c.output('lens-note', notes[key][1]);
    }
    c.on('[data-lens]', 'click', event => select(event.currentTarget.dataset.lens));
    select('ui');
  });
})(typeof window === 'object' ? window : globalThis);
