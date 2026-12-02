# 历史年表 · 换机开发交接

接手原地图开发，请克隆 `codex/map-review-184-317`。这次地图修订的代码基线是 `c414c9d`。仓库包含地图、史料与阅读发布包，也包含从零建立 SQLite 的结构、迁移和 SQL 数据。只做这版地图开发，可以直接从仓库开工。[地图基线提交](https://github.com/ZedekiahS/ChronoAtlas/commit/c414c9d0c35c5221d1d3cb2af4b25ffd2f4f7cb7)

**要接续旧机工作，登录有权访问私有换机仓库的 GitHub 账号，按专用说明下载并恢复数据库、人物索引和草稿，再启动地图。** [下载和恢复旧机工作包](./restore-machine-package.md)

## 在新电脑启动

以下命令用于 Windows PowerShell。安装 Git 和 Node.js 24，npm 随 Node 安装。交接验证使用 Node.js 24.22.0、npm 11.19.1。macOS 或 Linux 使用同一套项目命令，把 `npm.cmd` 写成 `npm` 即可。

**1. 克隆审核分支，安装锁文件指定的依赖。**

```powershell
git clone --branch codex/map-review-184-317 https://github.com/ZedekiahS/ChronoAtlas.git
cd ChronoAtlas
git branch --show-current
npm.cmd ci
```

**2. 选择数据库来源。** 全新克隆运行以下命令，从仓库数据生成 `db/chronoatlas.sqlite`。若要原样接续旧机里的编辑或导入记录，先按下文「带走旧机现场」迁移数据库，再从第 3 步开始。

```powershell
npm.cmd run db:build
```

等终端出现 `Built history database` 再启动服务。建库命令遇到同名数据库会停止。

**3. 在两个终端运行服务。** 两个终端都要进入刚克隆的项目目录。

| 终端 | 命令 | 地址 |
| --- | --- | --- |
| 第一个 | `npm.cmd run api` | 本地 API 使用 5174 |
| 第二个 | `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort` | 前端使用 5173，自动转发地图请求至 5174 |

地图和史料阅读无需 AI 密钥。开发 AI 问答时再按 `.env.example` 配置自己的服务凭据。如果用本地 `.env` 保存配置，第一个终端改用 `node --env-file=.env --no-warnings scripts/history-api-server.mjs`。

**4. 确认新机读到了地图数据。** 在第三个 PowerShell 终端运行下列两行。第一行应返回 `True`。第二行在用当前公开种子新建的库上应返回 `164`，其中包括三韩、州胡和倭的七个新地块。2026-11-28 的原始换机快照返回 `157`。

```powershell
(Invoke-RestMethod 'http://127.0.0.1:5173/api/health').ok
(Invoke-RestMethod 'http://127.0.0.1:5173/api/frontend-china-control?year=316').adminBlocks.blocks.Count
```

打开 316 年扶风旧界，点双色地块。侧栏应显示「推定分据」和「槐里当时属始平郡」。点「地点详情」、刷新、再返回「中国地图」，应回到同一年、同一地块和原视野。另一个可读样例是 208—209 年南郡，可从原地图侧栏进入人物、事件和出处。[打开本机扶风地图](http://127.0.0.1:5173/?page=china&year=316&block=jin-280-317%3A%E6%89%B6%E9%A3%8E%E9%83%A1&mapView=31+32+22+17.6) · [打开本机南郡地图](http://127.0.0.1:5173/?page=china&year=208&block=%E5%8D%97%E9%83%A1)

## 带走旧机现场

| 想在新电脑继续什么 | 另外带走什么 |
| --- | --- |
| 已推送的地图、人物与出处阅读 | Git 分支与上面的建库步骤已包括所需文件 |
| 旧机上直接录入、审核或导入的数据库内容 | 旧机 `db/chronoatlas.sqlite` 的一致性备份，按下文私下传输 |
| 尚未发布的资料整理 | 所需的 `data/import-drafts/`、`data/backups/`，以及自己保存的原始资料 |
| 人物索引样式、产品规划等本地工作 | 旧机上另行整理的 Git 提交或逐文件副本。人物索引既有独立 CSS，也有与地图共用的 `src/main.tsx`，合并时按差异移植 |

旧机有尚未推送的种子文件修改；仓库还原的是已提交版本。完整迁移时按需要**同时带走数据库和未提交文件**，两者保存的是不同工作。依赖和构建产物可由 `npm ci` 和 `npm run build` 重建。

在**旧机项目根目录**执行下列命令，可用 SQLite 自带的备份机制生成一致副本。输出在 Git 忽略的 `tmp/`，同名文件存在时命令会停止。

```powershell
node --no-warnings --input-type=module -e "import {DatabaseSync,backup} from 'node:sqlite'; import {mkdirSync,existsSync} from 'node:fs'; mkdirSync('tmp',{recursive:true}); const out='tmp/chronoatlas-transfer.sqlite'; if(existsSync(out)) throw Error('Choose a new backup filename'); const db=new DatabaseSync('db/chronoatlas.sqlite',{readOnly:true}); try {await backup(db,out)} finally {db.close()}"
Get-FileHash -Algorithm SHA256 .\tmp\chronoatlas-transfer.sqlite
```

将副本私下传到新电脑，用 `Get-FileHash` 对照旧机输出。新克隆中若还没有数据库，将副本放为 `db/chronoatlas.sqlite`，从第 3 步启动。若已有数据库且想保留两份，将副本放为 `db/chronoatlas-from-old.sqlite`，在启动 API 的终端运行以下命令。

```powershell
$env:HISTORY_DB_PATH = 'db/chronoatlas-from-old.sqlite'
npm.cmd run api
```

## 此版本的验证结果与已知缺口

2026-11-28 在独立克隆中安装锁定依赖，从仓库种子建库并完成生产构建。184、208、316、317 年通过前端代理各读取到 157 个地块，同时读到了赤壁固定发布版本。文末两组回归共 54 项通过。

`npm.cmd run validate:data` 是只读的全库内容校验。此版本会在 `Every person needs at least one role` 处停止。对新建库和旧机库分别查询，两边各有 511 名人物缺角色记录，另按生平记录检查也各缺 511 人。SQLite 快速完整性检查均为 `ok`。若在新机遇到这一条，可继续核验地图和阅读包，人物缺口留待按史料整理。校验指定副本可用 `npm.cmd run validate:data -- --db=db/chronoatlas-from-old.sqlite`。

## 给接手开发的人

在新电脑用 Codex 时，打开克隆出来的 `ChronoAtlas` 目录，可以直接告诉它：“先读 `docs/development-handoff.md` 和 `docs/map-control-audit-184-317.md`，检查当前分支与本地修改，按文档启动原地图。先确认 316 年扶风旧界的点击、出处与返回，再继续本次任务。”这两份文档提供项目上下文，不用翻旧机的聊天记录。

- 读者先选年份，再点原地图上的任意地块。势力和州是两种独立着色模式。人物、事件前后及出处从地块侧栏进入，返回时保留年份、视野、选区和筛选。后续补地区内容，请复用这条路径。
- 郡界轮廓参考约 262 年。地点、势力和当年行政隶属各取相应依据。同期有据或推定分据用双色，年内先后易手用中性斜纹并列出经过，证据不足保持灰色。相邻地块之间的虚线表示归属示意。正式页面只显示读者需要的信息。
- 地图交互与详情入口在 `src/main.tsx`。按年份取势力、州属和依据看 `src/reader/provinces.ts`，侧栏看 `MapControlNotes.tsx` 与 `MapReadingPanel.tsx`，刷新与返回看 `navigation.ts`。这些模块均位于 `src/reader/`。地区资料在 `data/china-control-*.v1.json`，赤壁固定阅读版本在 `data/reader-releases/`。
- 改完可跑以下回归。第一条覆盖地图、州属、黄巾、边界与导航；第二条覆盖固定发布版本。运行中的原地图另可用 `node --no-warnings scripts/audit-map-years.mjs --api` 逐年复核。[184—317 年核查说明](./map-control-audit-184-317.md) · [317 年逐块依据](./map-gray-317-review.csv)

```powershell
node --no-warnings --test-isolation=none --test scripts/faction-borders.test.mjs scripts/province-affiliations.test.mjs scripts/yellow-turbans.test.mjs scripts/reader-navigation.test.mjs scripts/lib/map-validation.test.mjs
node --no-warnings --test-isolation=none --test scripts/reader-release.test.mjs
npm.cmd run build
```
