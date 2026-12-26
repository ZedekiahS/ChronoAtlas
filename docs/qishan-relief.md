# 第一次北伐沙盘的分层设色与山地晕渲

沙盘使用现代数字高程模型来辨认秦岭、汉中盆地、渭河平原与陇右山地的相对形势。汉中盆地与渭河平原呈麦黄色，山地由黄绿渐转黛绿，高峰渐转岩褐、浅岩色。色带只表示海拔，明暗随坡向和坡度变化。地表颜色与魏蜀归属无关，普通地图仍沿用原有的势力着色。

从汉中北望，可比较秦岭山脊和两侧谷地的走向。仅凭这张图不能认定公元 228 年的道路、河道、军营、取水地点或某支军队的实际路线，也不能推算行军天数。街亭近景是单独绘制的战术示意。各幕的史料和推想范围见[地图依据](qishan-geography.md)。

## 数据和署名

2026 年 12 月 26 日从 [AWS 开放数据登记册中的 Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 获取 Terrarium 高程瓦片。逐张读取 323 张瓦片的 `x-amz-meta-x-imagery-sources` 响应头，合计出现 SRTM、GMTED 和 ETOPO1 三种来源。瓦片级来源清单不能证明某个像素具体取自哪一份数据。

- SRTM and GMTED2010 terrain data courtesy of the U.S. Geological Survey.
- Global ETOPO1 terrain data, U.S. National Oceanic and Atmospheric Administration.

[Mapzen 数据来源](https://github.com/tilezen/joerd/blob/master/docs/data-sources.md)和[许可及署名说明](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)将上述三种高程数据列为公共领域数据。本项目自行重投影、重采样、计算明暗并压缩，成图仅供历史地理阅读，不用于导航。

## 重建

在仓库根目录执行 `python scripts/build-qishan-hillshade.py`。需要联网、NumPy 及支持 WebP 的 Pillow。脚本复用普通地形构建器的瓦片地址和经纬度投影，在内存中拼接缩放级别 9 的高程数据。仅写入 `src/assets/terrain/qishan-hillshade.webp` 和同名 JSON。浏览器加载成图时无须访问外部瓦片服务。

范围为东经 100° 至 113°、北纬 30° 至 39°，左上为西北角。按像素中心双线性重采样到每度 204 像素的等距经纬网，得到 2652 × 1836 像素。按现代海拔在脚本的八个颜色节点之间线性插值。计算坡度时按纬度校正东西向距离。光源在西北，仰角 45°。原尺度晕渲占 48%，平滑后强调大山脉的晕渲占 52%。晕渲只调节明暗，保留各像素原有的经纬度，方便叠加地点和行军方向。范围、宽高和来源随图保存在 JSON 中。
