# 可控动效

当读者需要追踪位置、速度或阶段转换时，先选一个能说明关系的停点，再安排初态、操作与结果。静态比较就能看懂的内容用图或表。

| 观察任务 | 可运行源码 | 试一试 |
| --- | --- | --- |
| 同一物体两点的轨迹 | [滚动与摆线](local-roll/component.js) | 拖到半圈，比较轮心和轮缘。一个角度驱动整幅图。 |
| 一个量随时间分段变化 | [行程与停留](local-trip/component.js) | 在图上定位停车区间，看时间继续走而里程保持不变。 |

复制所需的 local- 目录到作者材料的 components 下，在正文放 `<!-- component: local-roll wheel -->` 或 `<!-- component: local-trip train -->`。也可按[组件契约](../extension/author.md)独立设计。在 component.json 顶层声明 `"motion":"anime"` 即可使用本地 Anime.js 5.1.0，构建时按页加载 UMD，直接读 `window.anime`。

- 连续变化可用 `anime.animate(state, {x: [0, 1], ease: 'linear', autoplay: false, onUpdate: draw})`，分段则用 `anime.createTimeline({autoplay: false})`。时间单位为毫秒。用真实输入算结果，画面只呈现此刻的值。
- 在组件根内取元素。先画可读的静态图，运行时再启用控制。滑块拖动先暂停，键盘也能定位，暂停时保留当前解释。减少动态效果时用停点切换。避免每帧播报或记录学习成绩。
- 用 `c.cleanup` 释放动画，切到后台暂停。复核首尾、关键中间状态、多实例、打印和关闭脚本后的结论。直接打开课程 HTML 即可观察。

[上游源码](https://github.com/juliangarnier/anime/tree/271ec6787976305647d63cb4d406a8b3ca4fe447) · [MIT 许可证](../../assets/vendor/anime/anime.LICENSE)
