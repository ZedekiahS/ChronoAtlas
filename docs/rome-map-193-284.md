# 罗马行省逐年地图 193–284

罗马页面的地图和中国郡图用同一种做法：每个行省每年一条归属记录，编译成逐年控制表，再做逐年播放和“与上年比较”。年份范围和首页中罗对照一致，为 193–284 年。

## 文件

| 文件 | 内容 |
|---|---|
| `data/rome-provinces-200.v1.json` | 49 个行省的边界（约公元 200 年，经纬度），由脚本生成 |
| `scripts/rome/build-rome-provinces.py` | 从 AWMC 数据生成上面的边界文件 |
| `data/rome-control-193-284.v1.json` | 势力表、状态表、出处表和逐年控制记录，是人工维护的源数据 |
| `src/reader/romeMapControl.ts` | 校验记录，并编译成与中国郡图同格式的逐年控制表 |
| `data/generated/rome-map-control-annual.v1.json` | 编译结果，前端直接读取 |
| `src/reader/RomeProvinceMap.tsx` | 罗马地图组件：逐年着色、播放、年度变化、行省说明 |
| `scripts/rome-map-control.test.mjs` | 数据和编译结果的测试 |

改了控制记录后运行 `npm run build:rome-map-control`，提交前用 `npm run check:rome-map-control` 确认编译结果是最新的。

## 底图来源和许可

边界来自古代世界地图中心（Ancient World Mapping Center, AWMC）的 [geodata](https://github.com/AWMC/geodata) 中 `roman_empire_ce_200_extent` 和 `roman_empire_ce_200_provinces` 两个图层，许可为 ODC Open Database License 1.0（ODbL），数据本身源自《巴林顿希腊罗马世界地图集》和 OpenStreetMap。按 ODbL，派生的 `rome-provinces-200.v1.json` 也以 ODbL 发布，并在文件内写明出处。

AWMC 的行省边界只有不带名字的线，有几处没有画全。脚本补了四条近似边界，并在输出文件的 `supplements` 里列出：

- 上、下不列颠的分界（迪河、默西河一线到沃什湾）
- 博斯普鲁斯海峡、达达尼尔海峡两处（色雷斯与小亚细亚分开）
- 加拉太与卡帕多奇亚的分界（哈里斯河流域，近似）

重新生成边界需要 Python 和 shapely：`python3 scripts/rome/build-rome-provinces.py <AWMC geodata 目录>`。

193–284 年都用这一套约公元 200 年的边界。叙利亚分省（194）、奥斯若恩设省（195）、美索不达米亚设省（约 198）、不列颠分省等变化写在对应记录的说明里，没有逐年改画边界。

## 控制记录怎么读

- 没有专门记录的行省年份按“常态统治”处理：归罗马中央，可信度为中，地图上颜色较浅。
- 有专门记录的年份标明势力、状态（实际控制、战事或争夺、名义属罗马、被占、附庸、撤出）、可信度和出处。出处写成“出处编号 · 卷章”，编号在同一文件的 `sources` 里。
- 可信度为低的情况包括：萨珊攻占美索不达米亚的确切年份、达契亚逐步失守的过程、雷蒂亚 260 年以后的归属、《罗马帝王纪》单独记载的僭主等。地图上用虚线边框标出。
- 帕尔米拉只从 262 年奥登纳图斯掌权起出现，270 年才进入阿拉伯、巴勒斯坦和埃及，271 年到加拉太、奇里乞亚，272 年被奥勒良收复。旧版本地 SQLite 地图把 260 年的克里特、亚细亚、埃及都标成帕尔米拉，这一版已改正，并有测试防止再出现。

## 和旧版罗马地图的关系

旧版地图（`roman-control-map-190-310`）只存在本地 `db/chronoatlas.sqlite` 里，经 `/api/frontend-roman-control` 读取，东部行省缺失、只有 6 个时间断点。前端现在改读上面的静态文件，不再请求这个接口。接口和导入脚本 `scripts/import-map-geometry-roman-190-310.mjs` 暂时保留，没有删除。
