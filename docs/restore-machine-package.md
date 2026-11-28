# 新电脑接入旧机工作包

这份说明配合 **ChronoAtlas-transfer-20261128.zip**。GitHub 提供地图代码和本说明；要恢复旧机工作，还须把 ZIP 通过 U 盘或私有文件传输带到新电脑。文件约 188 MiB，解压约 1.12 GiB。安装演练使用 Windows PowerShell、Git 和 Node.js 24。

**给新电脑 Codex 的第一句话**可以写成：“读取仓库根目录的 AGENTS.md 和 docs/restore-machine-package.md。我的换机包在［实际 ZIP 路径］，请核验后接入，启动原地图，验证旧库、导入草稿和人物索引。”

## 1. 准备仓库和 ZIP

新电脑如果已有 `codex/map-review-184-317` 的克隆，先查看 `git status`。有自己正在编辑的文件时，可在另一空目录克隆后接入，原项目照常保留。以下示例把新仓库放到用户目录的 `ChronoAtlas`。若已克隆，跳过 clone，调整下面的 `$repo` 即可。

```powershell
cd $HOME
git clone --branch codex/map-review-184-317 https://github.com/ZedekiahS/ChronoAtlas.git ChronoAtlas
$repo = (Resolve-Path .\ChronoAtlas).Path
$zip = Join-Path $HOME 'Downloads\ChronoAtlas-transfer-20261128.zip'
$unpacked = Join-Path $HOME 'ChronoAtlas-transfer-20261128'
```

`$zip` 改为收到的实际路径，`$unpacked` 选仓库以外的新空目录。整包 SHA-256 为 `1FCB9A3CB029AE010E2857A439234AE79789AAD377CFB667C5A0FC8D1D70CF8C`。摘要不符时重新传输原包。

```powershell
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne '1FCB9A3CB029AE010E2857A439234AE79789AAD377CFB667C5A0FC8D1D70CF8C') { throw 'ZIP checksum mismatch' }
Expand-Archive -LiteralPath $zip -DestinationPath $unpacked
```

## 2. 先预检，再恢复

脚本使用清单校验整个解压目录，再核对目标仓库、待写文件的基线与暂存区。包的 Git 基线为 `5f4561f`，包含本说明的后续提交可用。执行策略参数只对本次启动的 PowerShell 进程生效。

```powershell
$restore = Join-Path $unpacked 'restore.ps1'
powershell.exe -NoProfile -ExecutionPolicy Bypass -File $restore -Repo $repo -VerifyOnly
if ($LASTEXITCODE -ne 0) { throw 'Preflight failed; inspect the reported path before continuing.' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File $restore -Repo $repo
if ($LASTEXITCODE -ne 0) { throw 'Restore stopped; resolve the reported conflict before continuing.' }
```

全新克隆会接入 **77 个文件**，包括 SQLite、40 个导入草稿、两份地图数据备份、人物索引与主题、产品规划、设计和核查文档、未推送的代码和种子差异。恢复后 Git 显示本地修改是预期结果。两张仅存在于审核分支的辽东截图也会保留。

**记下脚本打印的 `Database for this transfer`。** 新克隆会使用 `db/chronoatlas.sqlite`。如已建了不同的同名库，旧机快照会保存到另一个按摘要命名的文件，脚本会打印准确的 `$env:HISTORY_DB_PATH` 命令。请在运行 API 的终端中使用该命令。已有改动与包内代码冲突时，先保留现场，另选干净克隆。相同文件在重试时会跳过。

## 3. 启动和验收

1. 在仓库根目录执行 `npm.cmd ci`。本包已提供旧机数据库，直接启动即可。
2. 在第一个终端按恢复脚本的输出设置数据库路径，再执行 `npm.cmd run api`。第二个终端进入同一目录，运行 `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`。
3. 打开 [本机 API 健康检查](http://127.0.0.1:5173/api/health)。应看到 `ok: true`，并确认 `database` 与脚本打印的路径一致。打开 [316 年扶风旧界](http://127.0.0.1:5173/?page=china&year=316&block=jin-280-317%3A%E6%89%B6%E9%A3%8E%E9%83%A1&mapView=31+32+22+17.6) 点地块和出处，再打开人物索引查看旧机样式。
4. 确认 `data/import-drafts/` 有 40 个文件、`PRODUCT.md` 和 `src/people-index-theme.css` 存在。旧库快照有 881 名人物、896 条生平、26,325 条出处提及。可运行 `npm.cmd run build` 及开发交接中的地图和阅读版本测试。[启动、回归命令与已知人物资料缺口](./development-handoff.md)

## 包内归档

`archive/history/` 保存旧机阶段核查脚本、CSV、截图、旧种子导出及两份历史数据库。`archive/worktree-20261121/` 保存早期工作区备份中特有的九份项目文件。它们随包验证，留在解压目录供查阅。

私包里含数据库和未发布草稿，请保留一份私人副本。Git 管理目录、账号凭据、依赖缓存、可重建的构建产物和服务日志均排除在外。此次范围限于旧机项目目录。
