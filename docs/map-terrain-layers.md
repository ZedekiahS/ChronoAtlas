# 地图的地形、河流与城市图层

中国地块图（184–317）在势力色块之上叠加三层，默认打开，右上角“地形”“城市”两个按钮可分别关闭，选择会记在浏览器里。

## 地形：山影与河流

- 山影图 `src/assets/terrain/china-hillshade.webp`（约 100 KB，经纬度等距，80–146°E、8–60°N）。灰度 128 表示平地，用 `mix-blend-mode: soft-light` 叠在色块上，平原和海面不改变颜色，山地只添一层明暗。
- 高程来自 AWS Open Data 的 [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)（Terrarium 编码，zoom 6）。这一缩放级别的数据取自 ETOPO1（NOAA）和 GMTED2010（USGS），均为美国政府公有领域数据；按该数据集的署名要求注明：*ETOPO1: Amante, C. and B. W. Eakins, NOAA; GMTED2010: U.S. Geological Survey*。
- 重建：`python3 scripts/terrain/build-hillshade.py china`（需要 numpy、Pillow，瓦片缓存在 `tmp/terrain-tiles/`）。
- 河流 `data/map-layers/china-rivers.v1.json` 取自 Natural Earth 10m 河流中线（公有领域），按名称和范围挑选、简化。重建：`python3 scripts/terrain/build-map-rivers.py`。
- Natural Earth 画的是现代河道。三处改用手描的汉代示意河道，写在 `data/map-layers/rivers-hand-traced.v1.json`，每条都注明依据：
  - 黄河下游：原阳以东改走王景治河后的东汉河道（濮阳、东阿、茌平、禹城、临邑、利津一线入海），不走 1855 年以后的现代河道。
  - 淮水下游：寿春以下经盱眙、淮阴独流入海，不画洪泽湖，也不入长江。
  - 洛水：Natural Earth 缺，按沿河城镇补画。长江口一段只画到江阴—南通一带。
  手描河道只适合这个比例尺的示意，位置参照谭其骧《中国历史地图集》第二册的大致走向，不是实测。
- 一级河流（黄河、长江）常显；二级在默认视野显示线、放大后显示名称；三级（泾、汾、沁、漳、颍等）放大后才显示。

## 城市与关隘

- 数据 `data/map-layers/china-places.v1.json`，47 处：都城、割据治所、重要城邑、关隘。坐标取遗址或今地，约 0.05° 精度。
- 图标：金色方框加红心 = 当年的皇帝都城；空心金框 = 割据势力或王国的治所；圆点 = 城邑；尖角 = 关隘。
- 都城和治所按 `roles` 的起止年切换，每条都引一句出处，例如 196–220 许为东汉都城，229 年后建业为孙吴都城，265–266 孙皓都武昌。地名也随年变化（秣陵→建业→建邺→建康，鄂→武昌，许→许昌）。
- 默认视野只画都城和治所，放大后才画其余城邑和关隘，避免压住地块颜色。地名重叠时都城优先，郡名会自动让开。
- 鼠标停在地块上，提示框会列出该地块内的城市及其当年身份。

## 换手动画

年份改变时（手动或逐年播放），归属与上一个显示年份不同的地块会闪一下亮边（约 2 秒，闪两次后淡出），色块颜色同时用 0.9 秒渐变过去。只在“势力”着色下出现；系统设为“减少动态效果”时不播动画，只短暂显示亮边。

## 测试

`node --no-warnings --experimental-test-isolation=none --test scripts/map-layers.test.mjs`（Node 24 可写 `--test-isolation=none`）检查：都城起止年与出处、关键年份的都城（188、192、200、225、230、265、290、314）、每处地点都落在某个地块内、河流坐标、闪烁只针对换手地块。

## 罗马行省图（193–284）

- 同样的三层：`src/assets/terrain/rome-hillshade.webp`（约 30 KB）由 `python3 scripts/terrain/build-hillshade.py rome` 生成，先做经纬度山影，再用地图自身的 d3 圆锥投影（`src/reader/romeProjection.ts`）重投影，所以和行省边界对齐。
- 河流 `data/map-layers/rome-rivers.v1.json`：莱茵、多瑙、尼罗、幼发拉底、底格里斯为一级；罗讷、波河为二级；其余为三级。奥龙特斯河 Natural Earth 缺，手描补上。
- 城市 `data/map-layers/rome-places.v1.json`，31 处。罗马为帝国都城，泰西封为帕提亚（至 225）和萨珊（226 起）王都；对立政权的驻地按年份出现：安条克（尼格尔，193–194）、卢格杜努姆（阿尔比努斯，196–197）、科隆与特里尔（高卢帝国，260–270 / 271–274，驻地有争议，已注明）、帕尔米拉（260–272）。只给都城和驻地写名称，其他城市只画点，鼠标停留可见名称。
- 年份变化时，归属或状态改变的行省同样闪两下亮边。
- 测试：`scripts/rome-map-layers.test.mjs`。
