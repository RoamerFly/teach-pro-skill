# 从观察任务选择动效

用一句话说明操作前后什么改变、什么保持不变。若只关心几个结果，用原生切换和并列对照。连续中间态能解释原因时，按需选下列能力。表中是本地 `window.anime` 的入口，七个参考组件只覆盖其中一部分。

| 要看的关系 | 可用接口 | 设计要点 |
| --- | --- | --- |
| 位置或量随时间变化 | `animate`、`createTimer`、`createAnimatable` | 图、读数和解释共用刻度。转折当下说明刚发生的事，经过一段时间再报时长。 |
| 前后阶段与并行分支 | `createTimeline`、`stagger` | 定义各段的开始、交接和结束，区分同时与依次。 |
| 沿路径运动或逐段绘制 | `createMotionPath`、`createDrawable` | 先留下整条参照线，再用标记显示已走部分。路径长度和真实时间分别建模。 |
| 轮廓变换 | `morphTo` | 起点、终点用同类图形，核对中间态。精确几何用参数重算顶点。 |
| 拖动、吸附和复位 | `createDraggable`、`clamp`、`snap` | 把屏幕坐标换成图中单位，限制可行范围，同时提供键盘输入。 |
| 弹性反馈与振动 | `createSpring`、`spring`、`damp` | 界面回弹可用缓动。物理实验用模型给出位移，播放时钟只负责取样。 |
| 位置重排 | `createLayout`、`animate` | 保留身份，按新顺序排 DOM。等宽单行可复用 [rowMotion](local-stable/component.js)，按实测高度抬起、让位、落下。 |
| 词组归属 | `splitText`、`stagger` | 按语义断句，保留完整原文。中文分词或公式优先用人工标注的片段。 |
| 滚动和作用域 | `onScroll`、`createScope`、`waapi` | 在组件根内查找元素，保留直接操作入口；离开页面暂停，卸载时销毁监听。 |

## 单一进度驱动多个读数

```js
const model = { progress: 0 };
const clip = anime.animate(model, {
  progress: [0, 1], duration: 4000, ease: 'linear', autoplay: false,
  onUpdate: () => draw(model.progress)
});
function locate(fraction) {
  clip.pause();
  const p = Math.max(0, Math.min(1, fraction));
  clip.seek(clip.duration * p);
  draw(p);
}
c.cleanup(() => clip.revert());
```

把 `draw` 换成当前知识的计算和绘制函数。拖动时调用 `locate`，减弱动效时保留直接定位。需要跨阶段时让各段共用一条时间轴。初次打开、关键停点、重新开始和打印时，都能读出知识关系。只将真正用到的组件随课装配，详见[参考目录](README.md)。
