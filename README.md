# 立创品牌页 · 商品卡片换肤

一个零依赖的油猴（Tampermonkey）脚本：只把**立创商城品牌页**（`list.szlcsc.com/brand/<id>.html`）的「商品列表区」换成**直角紧凑卡片**，页面其它部分（导航、品牌信息、类目/封装筛选、排序、翻页）保持立创原样。

## 安装

1. 浏览器安装 [Tampermonkey](https://www.tampermonkey.net/)（Edge / Chrome 扩展商店搜 Tampermonkey）。
2. 点这个链接即可安装（Tampermonkey 会弹出安装页，点「安装」）：
   - 直装：<https://raw.githubusercontent.com/ImLaPiGe/lcsc-card-skin/main/lcsc-card-skin.user.js>
   - 页面：<https://github.com/ImLaPiGe/lcsc-card-skin>
3. 打开任意品牌页即可看到效果（例如 `https://list.szlcsc.com/brand/18279.html`）。

更新：脚本头里写了 `@updateURL` / `@downloadURL`，Tampermonkey 会自己检查更新，不用重装。

卸载：在 Tampermonkey 面板里删掉该脚本，页面立刻恢复原样（脚本不改账号、不写站外数据）。

## 功能

- 直角紧凑卡片：1:1 大图在上；名称 / 型号 / 编号 / 封装 / 参数 / 描述在下
- 描述「放得下就全文、放不下才省略」（悬停看全文）
- 不堆价格梯度，只留「单价 + 库存」一行
- 总额大号标红，口径与页面「总额」一致（起订量 × 第一档价）
- 可按总额排序 / 总额区间筛选 / 本地搜索 / 仅看有货
- 滑到底自动加载下一页（每次只请求 1 页 30 条，不批量爬）
- 型号 / 编号 / 单价 / 库存 / 总额 点一下即可复制
- 卡片最底部直接「加入购物车」，按起订量下单（走立创自己的购物车接口）
- 想看原列表：点工具条上的「看原列表」（原列表恢复后右下角有「卡片视图」按钮可切回来）

## 文件说明

| 文件 | 说明 |
| --- | --- |
| `lcsc-card-skin.user.js` | 油猴脚本本体（v2.9.0） |
| `preview.html` | 离线预览页（1500 条快照，模拟翻页与加购，双击即可打开） |
| `使用说明.md` | 详细使用说明与 FAQ |
| `效果截图.png` | 实际效果截图 |
| `演示视频.mp4` | 演示视频（1920×1080） |
| `README.md` | 本文件 |
| `LICENSE` | MIT 许可 |

## 实现要点

- 只隐藏原列表的「表头 + 行 + 分页」，其它容器不动；原页的筛选/排序/翻页照常请求，脚本拦截 `/brand/product` 响应后直接重画卡片（不额外发请求）。
- 首屏直接读页面自带的 `__NEXT_DATA__`，随后只补 1 个请求拿第 2 页；之后滚动到底每次只请求 1 页（30 条）。
- 「加入购物车」调的是立创列表页同一个接口 `cart-api.szlcsc.com/cart/add/normal`（带 cookie 走当前账号购物车；未登录会提示先登录）。
- 全部本地运行：不登录、不改账号、不收集数据。

## 许可

MIT

内容由AI生成

---
AIGC:
  Label: "1"
  ContentProducer: 001191340100MA8QP9WJ5400000
  ProduceID: 8ba9dc6e-b8af-445f-97af-92857668b2bd:6c79365a-c2c7-4c3f-bdab-12f0c4613b4e
  ReservedCode1: ""
  ContentPropagator: 001191340100MA8QP9WJ5400000
  PropagateID: 8ba9dc6e-b8af-445f-97af-92857668b2bd:6c79365a-c2c7-4c3f-bdab-12f0c4613b4e
  ReservedCode2: ""
---
