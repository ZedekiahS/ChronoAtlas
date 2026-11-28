# 新电脑接入旧机工作包

旧机完整工作包是私有仓库 `ZedekiahS/ChronoAtlas-transfer` 中标签 `transfer-20261128` 下的 **ChronoAtlas-transfer-20261128.zip**。文件约 188 MiB，解压约 1.12 GiB。新电脑需要 Windows PowerShell、Git、Node.js 24 和 GitHub CLI。登录有该私库读取权限的 GitHub 账号即可下载。[私有 Release 附件页](https://github.com/ZedekiahS/ChronoAtlas-transfer/releases/tag/transfer-20261128) · [GitHub CLI 安装](https://cli.github.com/)

**给新电脑 Codex 的第一句话**可以写成：“请克隆 `https://github.com/ZedekiahS/ChronoAtlas.git` 的 `codex/map-review-184-317` 分支，按 AGENTS.md 下载并恢复旧机工作，启动原地图，验证旧库、导入草稿和人物索引。”

## 1. 准备仓库和 ZIP

在同一个 PowerShell 窗口顺序执行下面的命令。`$repo` 指向项目目录；已有其他开发工作时，可以换一个新目录克隆。ZIP 和解压目录放在仓库之外。

```powershell
$ErrorActionPreference = 'Stop'
$repo = Join-Path $HOME 'ChronoAtlas'
if (-not (Test-Path -LiteralPath $repo)) {
    git clone --branch codex/map-review-184-317 https://github.com/ZedekiahS/ChronoAtlas.git $repo
    if ($LASTEXITCODE -ne 0) { throw 'Clone failed' }
}
git -C $repo status --short --branch
if ($LASTEXITCODE -ne 0) { throw 'Check the repository path' }
$name = 'ChronoAtlas-transfer-20261128.zip'
$downloads = Join-Path $HOME 'Downloads'
$null = [IO.Directory]::CreateDirectory($downloads)
$zip = Join-Path $downloads $name
$unpacked = Join-Path $HOME 'ChronoAtlas-transfer-20261128'
```

下载命令固定了仓库、标签和附件名。首次登录按 GitHub 弹出的页面授权。下载遇到 404 时，确认当前账号可以打开上方私有 Release 页面。已有同名 ZIP 时直接比对整包 SHA-256；如摘要不符，先把原文件移到其他位置，再执行下载。

```powershell
$expected = '1FCB9A3CB029AE010E2857A439234AE79789AAD377CFB667C5A0FC8D1D70CF8C'
$candidate = $zip
if (-not (Test-Path -LiteralPath $zip)) {
    gh auth status --hostname github.com
    if ($LASTEXITCODE -ne 0) {
        gh auth login --hostname github.com --git-protocol https --web
        if ($LASTEXITCODE -ne 0) { throw 'GitHub login failed' }
    }
    $candidate = Join-Path $downloads ([guid]::NewGuid().ToString() + '.part')
    gh release download transfer-20261128 --repo ZedekiahS/ChronoAtlas-transfer --pattern $name --output $candidate
    if ($LASTEXITCODE -ne 0) { throw 'Private release download failed' }
}
if ((Get-FileHash -LiteralPath $candidate -Algorithm SHA256).Hash -ne $expected) { throw 'ZIP checksum mismatch' }
if ($candidate -ne $zip) { [IO.File]::Move($candidate, $zip) }
if (-not (Test-Path -LiteralPath $unpacked)) {
    $staging = $unpacked + '-' + [guid]::NewGuid().ToString()
    Expand-Archive -LiteralPath $zip -DestinationPath $staging
    [IO.Directory]::Move($staging, $unpacked)
}
```

## 2. 先预检，再恢复

先核对恢复脚本与清单，随后由预检校验目录内的每个文件和目标仓库中的待写路径。重复接入时可复用同一解压目录。若原目录的脚本或清单校验失败，请给 `$unpacked` 指定一个新路径，从上面的解压步骤重试。包的 Git 基线为 `5f4561f`，包含本说明的后续提交可用。执行策略参数只对本次启动的 PowerShell 进程生效。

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

## 3. 启动和验收

1. 在仓库根目录执行 `npm.cmd ci`。本包已提供旧机数据库，直接启动即可。
2. 在第一个终端按恢复脚本的输出设置数据库路径，再执行 `npm.cmd run api`。第二个终端进入同一目录，运行 `npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort`。
3. 打开 [本机 API 健康检查](http://127.0.0.1:5173/api/health)。应看到 `ok: true`，并确认 `database` 与脚本打印的路径一致。打开 [316 年扶风旧界](http://127.0.0.1:5173/?page=china&year=316&block=jin-280-317%3A%E6%89%B6%E9%A3%8E%E9%83%A1&mapView=31+32+22+17.6) 点地块和出处，再打开人物索引查看旧机样式。
4. 确认 `data/import-drafts/` 有 40 个文件、`PRODUCT.md` 和 `src/people-index-theme.css` 存在。旧库快照有 881 名人物、896 条生平、26,325 条出处提及。可运行 `npm.cmd run build` 及开发交接中的地图和阅读版本测试。[启动、回归命令与已知人物资料缺口](./development-handoff.md)

## 包内归档

`archive/history/` 保存旧机阶段核查脚本、CSV、截图、旧种子导出及两份历史数据库。`archive/worktree-20261121/` 保存早期工作区备份中特有的九份项目文件。它们随包验证，留在解压目录供查阅。

私包里含数据库和未发布草稿，请保留一份私人副本。Git 管理目录、账号凭据、依赖缓存、可重建的构建产物和服务日志均排除在外。此次范围限于旧机项目目录。
