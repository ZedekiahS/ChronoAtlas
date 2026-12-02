# 新电脑接入旧机工作包

旧机的两个 ZIP 保存在备份电脑的 `S:\Project\ChronoAtlasBackup`。换机时通过私人存储把两个文件一起复制到新电脑，并将下面的 `$backupDir` 改为实际目录。主包约 188 MiB，解压约 1.12 GiB，包含旧机数据库和草稿。补充包另存了地图数据和静态 API 导出脚本。新电脑需要 Windows PowerShell、Git 和 Node.js 24。

## 1. 核对两个 ZIP，准备恢复目录

在同一个 PowerShell 窗口执行下面的命令。ZIP 和解压目录应放在项目目录之外。要复原 2026-11-28 的工作现场，在专用目录创建干净克隆，并检出包内记录的 Git 基线。已有日常开发目录可继续独立使用。

```powershell
$ErrorActionPreference = 'Stop'
$backupDir = 'S:\Project\ChronoAtlasBackup'
$zip = Join-Path $backupDir 'ChronoAtlas-transfer-20261128.zip'
$supplement = Join-Path $backupDir 'ChronoAtlas-supplement-20261128.zip'
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne '1FCB9A3CB029AE010E2857A439234AE79789AAD377CFB667C5A0FC8D1D70CF8C') { throw 'Main ZIP checksum mismatch' }
if ((Get-FileHash -LiteralPath $supplement -Algorithm SHA256).Hash -ne 'C562A10AC8D9FEA944A8D7596E10CB4B9463A5E8486A139E1E8BFB99CBB5FD38') { throw 'Supplement ZIP checksum mismatch' }

$repo = Join-Path $HOME 'ChronoAtlas-recovery-20261128'
if (-not (Test-Path -LiteralPath $repo)) {
    git clone --no-checkout https://github.com/ZedekiahS/ChronoAtlas.git $repo
    if ($LASTEXITCODE -ne 0) { throw 'Clone failed' }
    git -C $repo switch -c recovery-20261128 5f4561f5ba6237177b5de8f9984d750a28d2596f
    if ($LASTEXITCODE -ne 0) { throw 'Recovery baseline checkout failed' }
}
git -C $repo status --short --branch
if ($LASTEXITCODE -ne 0) { throw 'Check the repository path' }

$unpacked = Join-Path $HOME 'ChronoAtlas-transfer-20261128'
if (-not (Test-Path -LiteralPath $unpacked)) {
    $staging = $unpacked + '-' + [guid]::NewGuid().ToString()
    Expand-Archive -LiteralPath $zip -DestinationPath $staging
    [IO.Directory]::Move($staging, $unpacked)
}
```

## 2. 先预检，再恢复

先核对恢复脚本与清单，随后由预检校验目录内的每个文件和目标仓库中的待写路径。重复接入时可复用同一解压目录。若原目录的脚本或清单校验失败，请给 `$unpacked` 指定一个新路径，从上面的解压步骤重试。包的 Git 基线为 `5f4561f`。如果预检报告种子文件与新提交冲突，请在新的专用目录按第 1 步检出该基线。执行策略参数只对本次启动的 PowerShell 进程生效。

```powershell
$restore = Join-Path $unpacked 'restore.ps1'
$manifest = Join-Path $unpacked 'manifest.json'
if ((Get-FileHash -LiteralPath $restore -Algorithm SHA256).Hash -ne '770CEAAC3559811C1EF925D362FC7C310FC4EF516218ADAB9C831D0DAFC0B2BE') { throw 'Restore script checksum mismatch' }
if ((Get-FileHash -LiteralPath $manifest -Algorithm SHA256).Hash -ne '4A7451F4061021064FF950C0E69AA1213645AF15DF10A3AD89654B59741AFFA7') { throw 'Manifest checksum mismatch' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File $restore -Repo $repo -VerifyOnly
if ($LASTEXITCODE -ne 0) { throw 'Preflight failed; inspect the reported path before continuing.' }
powershell.exe -NoProfile -ExecutionPolicy Bypass -File $restore -Repo $repo
if ($LASTEXITCODE -ne 0) { throw 'Restore stopped; resolve the reported conflict before continuing.' }
```

全新克隆会接入 **77 个文件**，包括 SQLite、40 个导入草稿、两份地图数据备份、人物索引与主题、产品规划、设计和核查文档、未推送的代码和种子差异。恢复后 Git 显示本地修改是预期结果。两张仅存在于审核分支的辽东截图也会保留。

**记下脚本打印的 `Database for this transfer`。** 新克隆会使用 `db/chronoatlas.sqlite`。如已建了不同的同名库，旧机快照会保存到另一个按摘要命名的文件，脚本会打印准确的 `$env:HISTORY_DB_PATH` 命令。请在运行 API 的终端中使用该命令。已有改动与包内代码冲突时，先保留现场，另选干净克隆。相同文件在重试时会跳过。

主包恢复成功后，将 `ChronoAtlas-supplement-20261128.zip` 解压到单独目录。把其中的 `data/regions-180-280-v2.json` 和 `scripts/export-static-api-snapshot.mjs` 按原相对路径复制到克隆目录。如果目标文件已经存在，只在 SHA-256 相同时跳过；内容有差异时保留两份，先比较改动。

## 3. 启动和验收

1. 在仓库根目录执行 `npm.cmd ci`。本包已提供旧机数据库，直接启动即可。
2. 在第一个终端按恢复脚本的输出设置数据库路径，再执行 `npm.cmd run api`。第二个终端进入同一目录，运行 `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`。
3. 打开 [本机 API 健康检查](http://127.0.0.1:5173/api/health)。应看到 `ok: true`，并确认 `database` 与脚本打印的路径一致。打开 [316 年扶风旧界](http://127.0.0.1:5173/?page=china&year=316&block=jin-280-317%3A%E6%89%B6%E9%A3%8E%E9%83%A1&mapView=31+32+22+17.6) 点地块和出处，再打开人物索引查看旧机样式。
4. 确认 `data/import-drafts/` 有 40 个文件、`PRODUCT.md` 和 `src/people-index-theme.css` 存在。旧库快照有 881 名人物、896 条生平、26,325 条出处提及。可运行 `npm.cmd run build` 及开发交接中的地图和阅读版本测试。[启动、回归命令与已知人物资料缺口](./development-handoff.md)

## 包内归档

`archive/history/` 保存旧机阶段核查脚本、CSV、截图、旧种子导出及两份历史数据库。`archive/worktree-20261121/` 保存早期工作区备份中特有的九份项目文件。它们随包验证，留在解压目录供查阅。

私包里含数据库和未发布草稿，请保留一份私人副本。Git 管理目录、账号凭据、依赖缓存、可重建的构建产物和服务日志均排除在外。此次范围限于旧机项目目录。
