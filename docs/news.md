# News / 动态

Edit `_data/news.yml`. Items appear in file order; put newer updates first.
The order is preserved for events in the same month. Three updates appear at a
time; swipe left or use the arrow buttons to see earlier updates.

```yaml
- date: "2026-10"
  text: "Started my postdoc at Waterloo."
  text_zh: "加入滑铁卢大学，担任博士后研究员。"
  enabled: true
```

- `date`: quoted `YYYY-MM`; use `YYYY` when a month is not confirmed.
- `text` / `text_zh`: a concise English / Chinese summary. Longer text wraps
  naturally and stays fully visible, with no line limit or truncation.
- `enabled`: optional; defaults to `true`. Set `false` to hide an item.
- `url`: optional. Leave it out for plain text, as in the current four updates.
  Add a site section such as `#teaching` or a full web URL when a link is useful.

编辑 `_data/news.yml` 即可维护全部动态。每条包含日期、中英文概括、可选链接和显示开关。
日期使用带引号的“年-月”，月份未确认时只填年份。按文件顺序显示，请把新动态放在前面；
同月的两条动态也严格保留文件中的顺序。省略 `enabled` 时默认显示；设为 `false` 即隐藏。
默认显示前三条，向左滑动或点击右箭头查看更早动态。目前四条均为纯文本，没有链接。

字号与正文一致，条目使用紧凑的自然行高。所有屏幕上，长动态都自动换行并完整显示，
不限制行数，不使用省略号截断。左右触摸手势切换动态，纵向手势继续滚动网页；
也可用左右按钮或在动态列表聚焦后按键盘方向键。
