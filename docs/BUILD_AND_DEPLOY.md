# Build And Deploy

本文件保存构建、预览验证、部署和远端信息。触发条件：运行数据管道、构建前端、启动 web、验证 HTTP 200、部署、处理 DB 推送时阅读。

## 完整构建

普通用户拉取仓库后的本地部署及 CI 构建使用随仓库的 `api/data/darkfindv5.db`，无游戏解包源时自动走 `DB_ONLY`。本流程不调用 `extractor/`，无需游戏目录、解包文件、AES、usmap 或 .NET SDK；保留 DB，运行 `./deploy.sh` 或下列构建步骤。DB 缺失或不可用时应取得完整 DB，不执行补丁解包，也不使用 `--rebuild-db`。

构建前先按 `docs/DEVELOPMENT_WORKFLOW.md` 检查并分类工作区；不要为了开始构建而提交未验证功能。只有已有本任务 WIP 需要保护时，才先创建 `wip:` checkpoint；干净工作区跳过。

```bash
git status --short                              # 1. 检查工作区
cd api && nohup python main.py > pipeline.log 2>&1 &  # 2. 数据管道（含 locale 字典导出）
cd web && nohup npm run build > build.log 2>&1 &      # 3. 前端构建（含 SSG 多语言 HTML 后处理）
# 4. 启动 web + 强制验证；构建进程结束且日志成功后执行
cd web && kill $(lsof -t -i:8081) 2>/dev/null; sleep 0.5; nohup npx vite preview --port 8081 --host 0.0.0.0 &>/tmp/vite.log &
sleep 2 && curl -s -o /dev/null -w "HTTP %{http_code}\n" http://localhost:8081/
```

管道、构建和 preview 都必须检查后台日志/进程状态，确认命令成功后才能进行适用的功能回归。HTTP 200 和功能测试通过后，回到 `docs/DEVELOPMENT_WORKFLOW.md` 执行 `SESSION_CHANGES`、精确 staging 和正式 commit。测试失败或中断时才使用 `wip:` 保存状态。
`python main.py` 在 search_index 步骤后自动运行 `build_locale_files`，生成 `data/json/locale/{lang}.json`（10种语言）。`npm run build` 中的 `ssg.mjs` 使用这些 locale 字典为每种语言生成 HTML 副本（dist/{lang}/...）。完整构建产物约 1.28 GB。

## 更新部署

本节专指维护者更新游戏补丁数据，是部署流程中唯一调用 `extractor/` 的场景。拉取仓库后使用已有 DB 部署，按上方「完整构建」执行。

用户说「更新部署」「补丁部署」时执行本流程：使用最新 usmap 直接从已安装游戏的容器更新 14 个目录，再全量重建 SQLite、运行 API 清洗、构建 Web 并验证预览。解包替代原来的 `~/sync_fmod.sh` 和手动 FModel 导出；每轮保留当前项目资源和上一轮旧资源，自动生成持久的资源差异 Markdown。后续数据处理与 Web 构建入口不变。

先按 [`extractor/README.md`](../extractor/README.md) 配置 `extractor/config.local.json` 的 `paksDirectory`，把最新 AES 和匹配游戏版本的 usmap 放在 `extractor/keys/`。固定范围由 `extractor/update-scope.json` 维护，包含所有子目录与新增资源；定位其他资源见 [`extractor/docs/FOLDER_DISCOVERY.md`](../extractor/docs/FOLDER_DISCOVERY.md)。

**usmap 必须向维护者索取**：映射由维护者在 Windows 上用 FModel 从当前游戏版本制作，网上没有与最新补丁同步的版本。需要新映射时直接询问用户，不要搜索或下载；游戏更新后先确认 `extractor/keys/` 中已有对应版本再开始解包。维护者产出的新映射默认备选位置为 `E:\Game\fmod`（WSL `/mnt/e/Game/fmod`），按版本号取用并复制到 `extractor/keys/`，不要全盘搜索 usmap 文件。批量导出 `Failed` 突增（数十至数百）且集中在类/结构反序列化时，说明映射不匹配，应停止并取得新映射后重跑。

```bash
git status --short
# 1. 在 extractor/ 中，锁定恢复与构建成功后运行（各步后台执行并检查日志）
nohup setsid dotnet bin/Release/net10.0/Extractor.dll \
  --manifest update-scope.json \
  --usmap keys/当前版本.usmap \
  --output-root output/update/Content \
  --apply-to /home/mio/fmod/Output/Exports/DungeonCrawler/Content \
  --report output/update/update-report.json > update.log 2>&1 < /dev/null &
# 仅当个别未重存的旧资源在新映射下失败、旧映射可导出且结果与上一轮逐字节相同时，
# 追加 --fallback-usmap keys/上一版本.usmap，并在报告中核对这些项为 unchanged。
# 2. 仅在报告确认解包替换全部成功后，在 api/ 中运行
nohup setsid python main.py --rebuild-db > pipeline.log 2>&1 < /dev/null &
# 3. 非 dev 分支：管道成功且 DB 可用后，在 web/ 中运行；dev 直接启动 Vite
nohup setsid npm run build > build.log 2>&1 < /dev/null &
# 4. 构建完成后按「完整构建」启动 preview，验证 HTTP 200 与适用回归
# 5. 按 DEVELOPMENT_WORKFLOW 记录并本地提交；推送需用户明确授权
```

规则：

- 解包进程结束且报告 `Completed=true`、`Applied=true`、`Failed=0`、`ApplyError=null`、`DiffDocument` 指向已生成的差异 Markdown 后，才能运行 API 管道。任一资源解析失败时保留项目目录；修正配置后重跑。使用 `--fallback-usmap` 时，逐项核对回退资源为 `unchanged` 或确认数据无变化，并把回退数量写入会话记录。
- 每个范围目录整体备份并替换：新资源进入项目 Content，原项目 Content 完整移动到 `BackupRoot`；差异文档统计更新、新增、删除和未变文件，保留在 `output/update/`。下一轮只清理带 `comparison-complete` 标记且对应差异文档仍存在、并且属于同一 `--apply-to` 目录的旧快照；未完成对比或其他项目的备份均保留。范围外目录保持原状。需要恢复时按解包模块文档操作。
- `--rebuild-db` 强制全量重建，由管道完成新 DB 的替换；管道必须后台跑并检查 `api/pipeline.log`，成功后用 sqlite-debug 确认 DB 可读、表数量正常。
- 非 `dev` 分支：管道成功后再运行 Web 构建，构建完成必须验证 preview HTTP 200。`dev` 分支跳过 Web 构建，按 AGENTS.md 启动 Vite 开发模式，无需验证 HTTP 200。
- 验证通过后更新 `docs/SESSION_CHANGES.md` 并精确 stage、本地提交；用户明确要求推送时才按下方「推送到 dnd9（含 DB）」执行，不要混入 `.playwright-mcp/` 等无关文件。
- 本地 DB 默认 `skip-worktree`；rebase/checkout 被 DB 挡住时，先 `--no-skip-worktree` 并移走文件，完成后再恢复。

## Lootdrop 变体构建范围

SSG 不为普通 lootdrop 变体生成全量实体文件，避免每个品质变体重复占用静态文件预算：

- 普通变体仅生成默认品质变体的 SSG HTML；默认后缀优先为 `_5001`，否则取最高可用品质。
- 普通非默认变体不生成 `dist/{lang}/lootdrops/{name}_{suffix}/index.html`，由浏览器 CSR 加载基底 JSON 后渲染。
- `_8001` 神器变体仍单独生成 SSG HTML。
- 无爆率后缀只生成静态提示壳；这类壳不包含完整实体 SSR 数据。
- 变体 URL 仍可由构建脚本注册，注册 URL 不等于生成实体 HTML 文件；`generateStatic: false` 的路由必须被跳过默认语言、多语言副本、legacy redirect 和 sitemap 输出。

## IndexNow

IndexNow 已接入主站 GitHub Actions：静态密钥文件随构建发布到 `dist/{key}.txt`，发布到 `gh-pages` 后自动读取该文件和各语言 sitemap，向 IndexNow API 批量提交 URL。

首次配置：

1. 将 IndexNow 提供的 `{key}.txt` 文件放入 `web/public/`，文件名和内容都必须是同一个密钥。
2. 推送一次 `main`，确认 `https://dnd9.icetar.com/{key}.txt` 返回该密钥文本。
3. 查看 Actions 日志，确认 URL 批次提交返回 `200` 或 `202`。

不需要配置 GitHub Secret。更换密钥时同步替换 `web/public/` 中的验证文件。

禁止直接执行实时输出的长流程命令。`python main.py`、`npm run build`、`./deploy.sh`、Playwright 全站测试等在 WSL 中必须使用 `nohup <command> > 日志文件 2>&1 &` 后台启动；随后用短命令检查进程和单独读取日志，避免等待前台流程结束而阻塞 TUI。

构建完成后必须验证 web 服务可用（HTTP 200），不可跳过。若返回非 200，必须排查错误并修复至返回 200 为止。

常见原因：端口被占用（本机 8080 由本地 WordPress/nginx 占用，预览固定用 8081；检查 `lsof -t -i:8081`）、构建产物损坏（`rm -rf dist && npm run build`）、数据文件缺失（运行 `python main.py`）。

## 仅前端改动

只改 `web/` 代码时，不需要跑数据管道，直接构建 + 启动预览。构建和适用功能回归通过后，再按 `docs/DEVELOPMENT_WORKFLOW.md` 提交；不要在构建前使用 `git commit -am` 保存未验证功能：

```bash
cd web && npm run build > build.log 2>&1      # 1. 前端构建（含 TS 类型检查 + SSG）
# 2. 启动web + 强制验证（同完整构建规则）
cd web && kill $(lsof -t -i:8081) 2>/dev/null; sleep 0.5; nohup npx vite preview --port 8081 --host 0.0.0.0 &>/tmp/vite.log & && sleep 2 && curl -s -o /dev/null -w "HTTP %{http_code}\n" http://localhost:8081/
```

## 一键部署

```bash
./deploy.sh > deploy.log 2>&1   # 管道 → 构建 → 启动服务；验证通过后再按开发流程精确提交
```

`deploy.sh` 的自动流程不能替代本地功能回归，也不能改变“测试通过后正式提交”的顺序。

## 数据流

```
仅补丁更新：extractor/ → 游戏 JSON → API 全量导入 → DB
所有构建：DB → api/main.py → api/output/json/ + api/src/img/
→ 自动交付 → data/{json/, img/}
→ npm run build → web/public/data/ → dist/data/
→ GitHub Actions → gh-pages 分支 → Cloudflare Pages → 浏览器 fetch → 注水渲染
```

无游戏文件部署：DB 含全部数据，`python main.py` 以 `DB_ONLY` 直接生成所有 JSON；`deploy.sh`、API 入口和 Web 构建均不会自动启动 `extractor/`。

## 远端

- **GitHub**: `https://github.com/milandomio/dnd9.git`
- **Token**: `.github_token`（`.gitignore` 中）
- **部署**: Actions → `gh-pages` 分支 → Cloudflare Pages（使用 CF 提供的三级域名根目录；不使用 `/dnd9/` 二级路径，也不需要 CNAME 文件）
- **Sitemap**: SSG 默认将全部语言 URL 合并到直接包含页面 URL 的 `sitemap.xml`；超过 Cloudflare Pages 的 25 MiB 或 Sitemap 50,000 URL 限制时，按低优先级语言逐个保留为 `sitemap-{lang}.xml`，根文件仍保持 `urlset`。所有语言子 sitemap 同时由 `robots.txt` 声明。

## 推送到 dnd9（含 DB）

DB 在 `.gitignore` 中，默认不跟踪。推送时临时加入，推送后立即取消本地跟踪，确保远程有 DB（供 Actions 部署）而本地不跟踪。

```bash
# 只在数据与适用功能验证通过后，按 DEVELOPMENT_WORKFLOW 精确提交；不要用 git add -A 混入其他 WIP
git add <本任务文件...> docs/SESSION_CHANGES.md && git commit -m "feat: <描述>"

git update-index --no-skip-worktree api/data/darkfindv5.db 2>/dev/null
if git diff --quiet HEAD -- api/data/darkfindv5.db; then
  git update-index --skip-worktree api/data/darkfindv5.db
  GIT_SSL_NO_VERIFY=1 git push origin main
  exit 0
fi
cp api/data/darkfindv5.db /tmp/darkfindv5.db
git add -f api/data/darkfindv5.db && git commit --no-verify -m "chore: update DB"
GIT_SSL_NO_VERIFY=1 git push origin main
git reset HEAD~1 && rm /tmp/darkfindv5.db
git update-index --skip-worktree api/data/darkfindv5.db
```
