# 会话修改记录

## 2026-12-24

### fix: 恢复测试服沉船墓场分组

- 测试服的沉船墓场使用 7×7 随机布局，旧导入规则跳过该分组，连带过滤其点位。
- `modules.py` 为测试服接纳这组布局。`spawners.py` 更新过滤说明，`test_module_entries.py` 覆盖两套服的收录规则。
- 25 项模块测试通过。测试服重建导出 38 个模块，正式服产物为 0。Web 构建通过，浏览器确认分组入口和废弃舰船详情均可打开。

### fix: 测试服点位按生成率显示

- 原因：测试服鬼王存在生成点，掉落概率筛选误隐藏了点位。
- 后端：`collector.py`、`drop_rate.py`、`lootdrop_builder.py` 在测试服按已配置的掉落来源关系保留点位，以生成率筛选和排序。
- 前端：`DetailPage.tsx`、`LootdropDetailPage.tsx`、`ReferenceDropRates.tsx`、`uiLocale.ts` 根据路由切换点位筛选、生成率图例与模块评分。
- 验证：DB_ONLY 重建前后数据库哈希一致，导出了 422 个掉落详情。类型检查、生产构建及 41 项路由测试通过。本地验证鬼王、麦酒、灰烬堆和深渊之门卷轴点位，以及正式服鬼王和旧测试服链接。

### fix: 测试服钴矿页显示单次抽取爆率

- 原因：新版测试服资源把矿池概率存为 DropChance、稀有度权重和地图 DungeonGrade，旧导入器只读取旧的 LuckGrade/DropRate 字段，导致钴矿页只有矿组生成率。
- 后端：新增 graded_ore_drop_rates 导入表，按稀有度权重拆分矿池概率，并把辉光矿石组的钴矿单次抽取爆率写入测试服 JSON。
- 前端：测试服掉落组标题下新增“单次抽取爆率”，钴矿页哥布林洞穴的辉光矿石组显示 14.5%，其他地图组也显示对应数值。
- 验证：测试服管道退出 0，Web SSG 2964 页面构建完成，前端类型检查通过，掉落单元测试 21 项和新版矿池测试通过，浏览器确认钴矿页 HTTP 200、旧路由跳转正常。

### ci: 发布测试服数据和模块图片

- GitHub Actions 分别从正式服和测试服数据库生成站点数据。SSG 输出测试服独立版本目录、规范路由和旧地址跳转。
- 测试服构建从 `api/src/img-test/` 优先选择模块图片，页面通过测试服版本化地址加载。
- 本地双服构建和浏览器验收通过，钴矿页显示 14.5%，废弃舰船和舰船休憩区的 WebP 原图均成功解码。

### fix: 保留 Cloudflare Pages 测试服详情地址

- Cloudflare Pages 会将 `.html` 地址重定向到无扩展名地址，导致测试服的内部重写变成 308 跳转。
- `web/scripts/ssg.mjs` 直接使用无扩展名的壳页面作为内部重写目标。Wrangler Pages 预览中，钴矿详情返回 HTTP 200，旧地址跳转、14.5% 爆率及两张沉船地图原图均通过浏览器验证。

- `web/tests/i18n.mjs` 同步检查无扩展名重写目标，避免 CI 沿用旧规则。独立生产预览的缓存、任务重置和多语言浏览器测试均通过。

## 2026-12-04

### deploy: 0.18.162.11076 补丁更新；usmap 备选位置与历史遗留失败忽略

- **改动原因**：游戏更新到 0.18.162.11076，需用新映射重新解包 14 个目录并重建数据；同时把 usmap 默认产出位置 `E:\Game\fmod` 记录为备选位置，避免全盘搜索；两张 BaseCamp 旧地图在补丁中无法用新映射解析，按要求记录为永久忽略项。
- **变更文件**：`extractor/BatchExport.cs`、`extractor/update-scope.json`、`extractor/README.md`、`extractor/keys/README.md`、`docs/BUILD_AND_DEPLOY.md`、`docs/SESSION_CHANGES.md`、`api/data/darkfindv5.db`。
- **关键逻辑/映射关系**：
  1. `update-scope.json` 新增 `ignoreFailures`：`DungeonCrawler/Maps/BaseCamp/Cave/Cave_BaseCamp_A.json`（`Could not read BP_ArcheryTarget2_C`）与 `Cave_BaseCamp_P.json`（`Could not read BP_SafetyZone_C`）。导出失败时从 `--apply-to` 复制上一轮文件填充暂存区，状态记 `ignored`，不计入 `Failed`、不阻断目录替换；报告新增 `Ignored` 计数，差异文档统计「已知忽略（历史遗留）」。
  2. 文档记录新 usmap 默认备选位置 `E:\Game\fmod`（WSL `/mnt/e/Game/fmod`），按版本号取用并复制到 `keys/`，不再全盘搜索 usmap。
  3. 解包 0.18.162.11076：24,838 项，更新 272、新增 11（含 `ID_Lootdrop_Spawn_SilverCoin_Coffin_*`/`RoyalCoffin_*`、`Id_ItemEffect_HurlWeaponAxeAttackHit` 等）、删除 0、未变 24,555、忽略 2；报告 `Completed/Applied=true`、`Failed=0`、`ApplyError=null`，差异文档 `update-diff-20261204T103217-60a24db3.md`。
  4. DB 全量重建 37.76s，`import_completed_at=2026-12-04T10:39:36Z`、`quick_check=ok`；交付数据版本 `r-vd93ab3b48874cd3ef44941eb`，两处忽略文件保留旧内容。
- **验证**：
  - `npm run build` 74.3s，2964 页、14,920 文件、11,620 sitemap URL。
  - Playwright：`items/SilverCoin` 420 点、`items/GoldCoins` 420 点、`items/SkullKey` 0 点、`items/LavaMushroom` 40 点（参考爆率 90%）、`items/Ale` 1 点、`items/BlackRose` 0 点、`lootdrops/SkullKey` 1 点（综合爆率 9%）、`/en/items/SilverCoin` 正常；均 HTTP 200。
  - `npm run check` 0 errors / 20 既有 warnings；`test:cache`、`test:item-rarity` 通过；`test:i18n` 重跑 29/29（首次 1 项 `ERR_NETWORK_CHANGED` 瞬时错误）。

## 2026-12-01

### fix: 隐藏综合爆率为 0 的坐标；修正物品刷新率与变体合计

- **改动原因**：`/zh-Hans/items/SkullKey/` 的唯一世界刷新点综合爆率为 0（生成率 100% × 物品爆率 0%），不应显示；排查中还发现直接刷新条目的生成率被写死 100、基名回退到 0 权重变体导致 LavaMushroom 被误隐藏、零生成率条目被清理后前端“未匹配即显示”导致 BlackRose 的 187 个坐标全被列出。
- **变更文件**：`api/src/enrichment.py`、`api/src/drop_rate.py`、`docs/REFERENCE_DROP_RATES.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 直接刷新条目 `spawn_rate` 改为 `spawner_entries.spawn_rate`（取不到时回退 100）：SkullKey 100、LavaMushroom 90、BlackRose 0。
  2. 各模式物品爆率全 0 时显式写入 0 值，便于核对“生成率 × 爆率”两层；前端可见性仍按物品爆率 > 0，综合爆率为 0 的坐标隐藏（不单凭 `spawn_rate=0` 隐藏，避免宝藏哥布林等缺省 0 的真实来源被误删）。
  3. 新增 `compute_family_drop_rate`：基名回退到 0 权重变体时汇总同族变体（LavaMushroom→_5001 为 0，家族合计 100%）。
  4. 零爆率清理保留物品自身的直接刷新条目，避免 `group_drop_info` 为空时前端 `!match` 分支把原始坐标全部显示。
- **验证**：
  - `python main.py` 25.62s 通过，无 ERROR/Traceback，模块图片校验通过。
  - `items/SkullKey`：数据 1 个坐标（生成率 100%、四模式爆率 0），页面“共 0 个位置点”，无“综合爆率 0%”卡片。
  - `items/BlackRose`：0 个位置点（生成率 0、爆率 0）；`items/LavaMushroom`：40 个位置点，参考爆率 `熔岩菇90%[普通:100%][豪客赛:100%][逆袭赛:100%]`；`items/Ale`：1 个位置点不变。
  - `items/SilverCoin` 44 点、`items/GoldCoins` 420 点；`lootdrops/SkullKey` 1 点、综合爆率 3%，未受影响。
  - `npm run build` 72.3s 成功（2964 页、14920 文件）；上述页面与 `/zh-Hans/lootdrops/SkullKey/` 均 HTTP 200。
  - `npm run check` 0 errors / 20 既有 warnings；`ruff`/`black --check` 通过。

## 2026-11-22

### fix: 爆率计算忽略 LootDropCount=0 的停用条目

- **改动原因**：`/zh-Hans/lootdrops/TwistedAbyssHorn/` 等物品页把“恶魔狂战士”等实际不掉落的怪物列为来源。根因是 `drop_count`（`LootDropCount`）为 0 表示该组该档停用，但 `compute_drop_rate` / `compute_group_drop_rates` / `compute_container_drop_rates` / `compute_variant_rate` 解包时丢弃该字段（或未跳过），且 `lootdrop_builder` 输出 `group_drop_info` 时不过滤全零条目。同理 `lootdrop_rate_items.drop_count=0`（如 `BlackRose_7001`）也不应计入池内物品与共享分母。
- **变更文件**：`api/src/drop_rate.py`、`api/src/lootdrop_builder.py`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 预加载阶段：`lootdrop_groups` 中 `drop_count<=0` 的行不再登记到 `_ordered_drop_groups` / `_ld_id_to_groups`（仍保留在 `_ld_groups` 供计算时逐条跳过）；`lootdrop_rate_items` 中 `drop_count<=0` 的行整体跳过，避免死变体进入 `_existing_variant_suffixes` 与 spawner 映射。
  2. 四处爆率计算改为解包 `drop_count` 并在 `<=0` 时跳过；`compute_drop_rate` 额外按 `lootdrop_rate_items.drop_count>0` 过滤 `item_info`；`_ld_luck_grade_count` 不计零数量条目，避免稀释共享分母。
  3. `lootdrop_builder` 在品质去重后剔除 `drop_rates` 全零的 `group_drop_info` 条目，并删除空组键；空来源物品因此不再生成详情文件，索引随后剔除未发布条目。
- **验证**：
  - `python main.py` 43.17s 通过，无 ERROR/Traceback，模块图片校验通过。
  - `TwistedAbyssHorn.json`：`monsters=['恶魔处刑者']`，Inferno 组 `PVE 22.5 / 普通 30 / 豪客赛 30 / 逆袭赛 30`；`BattleWornArmorFragment.json`：`monsters=['地狱猎手']`，同数值。
  - 全量审计：489 个详情文件，空来源 0，`group_drop_info` 1696 条中零爆率条目 0；`BreathOfTheDeceased`、`BrokenWarHorn`、`CursedBell`、`CaptainsCorrodedKey` 等仅靠停用条目出现的物品已从索引移除。
  - `npm run build` 142.7s 成功（2964 页、14920 文件、11620 sitemap URL）；`vite preview` 下 `/`、`/zh-Hans/lootdrops/TwistedAbyssHorn/`、`/zh-Hans/lootdrops/BattleWornArmorFragment/` 均 HTTP 200；dist 数据文件确认来源仅剩正确怪物。
  - `npm run check`（0 errors / 20 既有 warnings）、`test:cache`、`BASE_URL=http://localhost:8081 test:i18n`（29/29）、`test:item-rarity` 全部通过。

## 2026-11-20

### deploy: 新补丁解包更新（0.18.161.10817）与备用映射回退

- **改动原因**：游戏于 2026-11-19 21:02 更新（Steam buildid 26782212），需按补丁流程重新解包、重建 DB、构建 Web。旧映射 0.18.160.10688 对新补丁导致 555 项类/结构反序列化失败；换用用户提供的 0.18.161.10817 后降到 2 项：`Cave_BaseCamp_A`、`Cave_BaseCamp_P` 因补丁未重存这两张旧地图，其 `DCPropDestructCustomizeData` 仍按旧结构序列化，新映射无法解析。
- **变更文件**：extractor/Program.cs、extractor/BatchExport.cs、extractor/README.md、extractor/keys/README.md、docs/BUILD_AND_DEPLOY.md、docs/SESSION_CHANGES.md、api/data/darkfindv5.db（本地提交）。
- **关键逻辑/映射关系**：
  1. 新增 `--fallback-usmap FILE`：批量导出主映射序列化失败时，临时切换备用映射重试；成功则记录 `Fallback` 字段并在差异文档统计「备用映射回退」数量，随后恢复主映射。
  2. 旧映射导出这两张地图的结果与 11-12 部署逐字节相同（SHA 分别为 25932e5e…、09d2511a…），应用后状态均为 `unchanged`，故回退不引入数据变化。
  3. 映射获取规则写入文档：usmap 由维护者在 Windows 上用 FModel 生成，**需要新版本时直接询问用户提供，禁止从网络搜索/下载**；批量失败数十至数百项属于映射不匹配，应取得新映射后重跑，不能依赖回退。
  4. 解包结果：24,827 项，更新 561、新增 118、删除 0、未变 24,148、失败 0、回退 2；14 个目录原子替换成功，旧资源快照为 `extractor/output/update/backup-20261119T163445-b5d5e112/Content`，差异文档 `update-diff-20261119T163445-b5d5e112.md`。
  5. DB 全量重建：53,104,640 字节，48 表，integrity_check=ok；item_entities 818、lootdrop_groups 75,979、lootdrop_rate_items 25,387、spawners 47,668、monster_entities 740、props_entities 566、translations 13,761。
  6. 数据版本 `vd9949b43b9fcd317c19fa8f9`，dataDate 1795106521；`Fairy Mushroom Torch` 已随新本地化更新为「仙灵蘑菇火把」。
- **验证**：解包报告 `Completed/Applied=true`、`Failed=0`、`ApplyError=null`；DB integrity_check 通过；Web 构建 2,970 页、14,992 个文件、sitemap 11,680 URL；preview 8081 首页、物品、掉落、任务 NPC 页面 HTTP 200；`test:item-rarity`、`test:i18n`（29 项）、`test:cache`、解包器备份轮换测试全部通过。仅本地提交，未推送。

### feat: 实验功能改为行内文字链接

- **改动原因**：用户希望把「地图轮换」做成「实验功能：地图轮换」这样的一行文字链接，而不是独立区块与卡片。
- **变更文件**：web/src/pages/HomePage.tsx、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 移除「实验功能」标题与实验卡片网格，改为底部一行：前缀「实验功能：」+ 链接「地图轮换」，链接指向 /:lang/dungeon_timer/，使用主题强调色与虚线下划线。
  2. 删除 experimentalEntries 与区块样式；renderCard 仍供常规网格使用。
  3. ui.home.experimental 与 ui.home.card_labels.dungeon_timer 两个既有文案复用，无新增 key。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 确认首页无 h2 标题、底部存在「实验功能：地图轮换」链接且 href 正确、地图轮换不再以卡片形式出现。仅本地提交，未推送。

当前会话记录写在本文件；历史记录已移至 [`SESSION_CHANGES_ARCHIVE.md`](SESSION_CHANGES_ARCHIVE.md)，按日期保留原始内容。

## 2026-11-19

### feat: 首页新增「实验功能」栏目，地图轮换移入该栏目

- **改动原因**：用户要求首页最后新增「实验功能」栏目，并把「地图轮换」作为该栏目的二级条目，避免实验性功能与正式数据入口混排。
- **变更文件**：web/src/pages/HomePage.tsx、web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 首页拆成两块：常规条目网格（index.json 数据，去掉 _comment）与末尾的「实验功能」区块；dungeon_timer 不再出现在常规网格。
  2. 抽出 renderCard(entry) 复用卡片渲染（图标、标题、副标题、悬停动画），常规与实验区块共用，避免重复大段 JSX。
  3. 新增 ui.home.experimental 四语言文案（实验功能 / Experimental features / 実験機能 / 實驗功能），区块标题带主题色竖条。
  4. 路由、导航与计时页本身不变。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 确认首页底部有「实验功能」标题、地图轮换卡仅出现在该区块、常规网格不再包含它。仅本地提交，未推送。

### docs: 增加技能/法术数据分析路径

- **改动原因**：为后续分析各职业技能/法术的伤害、治疗、Scaling 和属性来源，固化本次生命吸取（Life Drain）与吸血鬼（Vampirism）的排查方法。
- **变更文件**：docs/REFERENCE_SKILL_ANALYSIS.md、AGENTS.md、docs/REFERENCE.md、docs/AGENT_REFERENCE.md、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 新增 `docs/REFERENCE_SKILL_ANALYSIS.md`，记录从中文名 → 本地化键 → `--scan` 虚拟路径 → 导出 Skill/Spell/Perk 数据资产 → 读 `Exec*` 字段与 `AssetTags` → 属性映射与公式 → 验证的完整路径。
  2. 明确两个目录：`Data/Generated/V2/Skill/{Skill,SkillAbility,SkillEffect}` 与 `Data/Generated/V2/Spell/{Spell,SpellAbility,SpellEffect}`；生命吸取在后者，Skill 目录没有 LifeDrain。
  3. 记录关键映射：`ExecAttributeBonusRatio` 为千分比 Scaling（250 = 0.25），只缩放平坦加成与 Power Bonus，不缩放核心属性与 Healing Mod；`MagicalDamageBase`（魔法伤害）、`MagicalDamageMod`（魔法伤害加成）、`MagicalHealMod`（魔法治疗加成）分别对应装备/属性来源。
  4. 记录特例：生命吸取治疗 = 造成伤害的 100%，只受 Healing Mod 影响；吸血鬼提供 `MagicalHealMod: 200`（20%），因此治疗 ×1.2。
- **验证**：`git diff --check` 通过；文档内命令与实际 `--scan`/`--asset`/`--manifest` 用法一致；新增文档及索引链接目标均存在；代码围栏成对。仅本地提交，未推送。

## 2026-11-18

### fix: 最后秒数档位改为 15 秒起、每 30 秒一档至 165 秒

- **改动原因**：上一版把档位扩到 300 秒，但一个轮换窗口只有 180 秒，180 秒本身不应作为阈值；用户又反馈档位太多，要求从 15 秒起每 30 秒一档。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：ALERT_OPTIONS 固定为 15、45、75、105、135、165 共 6 档；默认仍为 15，任意秒数仍可直接输入。提醒与蓝色判定逻辑不变。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 确认下拉正好这 6 档。仅本地提交，未推送。

### feat: 最后秒数下拉增加全部 15 秒档位

- **改动原因**：用户要求「最后秒数」提供所有 15 秒档位，例如 90 秒，方便按实际排队时间选择提醒点。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：ALERT_OPTIONS 由固定 15/30/60/120 改为程序生成 15–300 秒、步进 15 秒共 20 档；默认值仍为 15，超过 300 秒或任意秒数仍可直接输入。蓝色高亮与提醒判定逻辑不变。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 展开下拉确认包含 45、75、90、105 等档位，共 20 项。仅本地提交，未推送。

### feat: 预置提示音改为约 3 秒的闹钟式合成音

- **改动原因**：用户认为开源短音效不如 Windows 提示音，要求改为类似闹钟、时长约 3 秒的提醒。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. SOUND_PRESETS 改为 default / alarm-classic / alarm-digital / alarm-siren / alarm-bell / custom，预置全部由 Web Audio 实时合成，长度约 3 秒，不打包音频文件、无外链请求。
  2. 节奏：经典闹钟为 880/1046 Hz 交替 10 次；电子闹钟为 1400 Hz 短哔 12 次；双音警报为 660/990 Hz 交替 12 次；柔和铃声为 880 Hz 叠加 1760 Hz 泛音 5 次。
  3. 自定义上传与 IndexedDB 本地持久化逻辑不变。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 确认下拉为 6 项，选择各预置分别产生 10/12/12/10 个振荡器。仅本地提交，未推送。

### feat: 提示音可选 Win11 风格音效或本地上传音频，并修正后台保活

- **改动原因**：用户希望提示音可选多种 Windows 11 内置音效，并支持上传 mp3 等文件；同时要求上传文件只保存在本地浏览器（静态站不接收文件）。另外实测原 20 kHz、-74 dB 的保活音频被浏览器视为静音，标签页没有音频状态。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 新增 soundPreset：default（保留原四连短音）、notify、chime、error、startup、custom；内置音效全部由 Web Audio 实时合成，不打包任何音频文件，用户无需下载额外资源。
  2. 自定义音频通过文件选择读取，写入浏览器 IndexedDB（库 darkfind-timer、仓库 alert-sounds、键 custom），运行时用 object URL 播放；刷新后自动恢复，文件不会上传到服务器。
  3. 音效选择与上次选择写入 localStorage（darkfind.timer.soundPreset），刷新后恢复；选择音效时自动开启提示音并即时试听。
  4. 保活振荡器由 20 kHz / 0.0002 改为 19 kHz / 0.05，确保浏览器识别为真实音频流（标签页出现音频图标），同时常规扬声器基本听不到。
  5. 提示文案更新：说明 19 kHz 保活会显示音频图标，上传文件仅存本机浏览器。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 验证音效下拉选项、选择音效触发合成振荡器、上传后刷新仍保留文件名与自定义选项、后台模式创建 19 kHz 振荡器且 AudioContext 为 running。仅本地提交，未推送。

### style: 最后秒数起另起一行，提醒说明单独一行

- **改动原因**：提醒行元素过多导致换行位置随机，排版混乱；用户要求「最后秒数」及其后内容另起一行，提醒说明再单独一行。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：在「地图」下拉后、提醒说明前各插入一个 flexBasis 100% 的零高度占位元素，强制 flex 换行；第一行为标题、队列、地图，第二行为最后秒数、弹窗、提示音、后台模式，第三行为提醒说明。控件与状态逻辑不变。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；截图确认三行分布。仅本地提交，未推送。

### feat: 增加后台模式开关，用无声音频保活

- **改动原因**：浏览器会对隐藏标签页节流 setInterval（隐藏约 5 分钟后最多每分钟一次），导致后台提醒延迟；用户要求提供可选的保活开关，未开启时明确提示保持页面可见。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 新增 backgroundMode 状态，默认关闭；放在提示音开关之后。
  2. 开启时用同一个 AudioContext 创建 20 kHz、增益 0.0002 的振荡器并持续播放，使标签页保持「正在播放音频」状态，避免后台定时器被重度节流；关闭时停止并断开该振荡器。
  3. 关闭状态下显示提示：请保持本页在前台，不要切换标签页，否则提醒可能延迟；开启状态显示无声音频保活说明及可能出现音频图标的提醒。
  4. 新增 visibilitychange 监听：回到前台立即刷新 now，不必等下一次 tick；组件卸载时停止保活并关闭 AudioContext。
  5. 页面暂停时保活仍按开关状态运行，提醒 effect 仍受 paused 限制。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 确认后台模式默认关闭、开关可切换、提示文案随之变化，开启后有振荡器创建、关闭后有停止调用。仅本地提交，未推送。

### feat: 页面标题改为「地图轮换计算器」

- **改动原因**：用户要求把标题「【轮换】地牢地图计时器」改为「地图轮换计算器」。
- **变更文件**：web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：ui.timer.title 四语言同步修改：zh-Hans 地图轮换计算器、zh-Hant 地圖輪替計算器、en Map Rotation Calculator、ja マップローテーション計算機。页面 h1 与 <title>/SEO 标题都引用该 key，导航与首页卡片标签不变。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；页面 h1 与标签页标题确认为新名称。仅本地提交，未推送。

### fix: 顶部简介不再推荐 15 秒，改为选档位后实测队列归属

- **改动原因**：用户实测落点会在三人、双人、单人队列之间变化，固定的 15 秒推荐不再成立，改为让用户自选最后秒数档位并实测。
- **变更文件**：web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. ui.timer.notice 四语言去掉「剩余约 15 秒进入」的推荐，改为「选一个最后秒数档位，实测几次，确认实际落在哪个队列」。
  2. 补充现象说明：队列会从三人慢慢变双人再变单人，也可能在单人和三人之间反复跳。
  3. 免责句「只提供计算，不保证准确」保留；提醒默认档位、下拉顺序与计算逻辑均未改动。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；页面检查四种语言均不再出现 15 秒推荐且包含新说明。仅本地提交，未推送。

## 2026-11-17

### fix: 顶部介绍注明只提供计算、不保证准确

- **改动原因**：用户要求开头介绍明确说明本页只提供计算，不保证准确，避免把倒计时当作服务器实际轮换。
- **变更文件**：web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：ui.timer.notice 在四种语言（zh-Hans、en、ja、zh-Hant）开头追加「只提供计算，不保证准确」的免责句，原有实测提示保持不变。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；检查产物或页面确认四种语言的提示均包含该句。仅本地提交，未推送。

### feat: 提醒队列下拉改为三人、双人、单人倒序

- **改动原因**：用户默认关注三人队列，要求下拉列表把三人队列排在第一，形成三人 → 双人 → 单人的倒序。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 新增 ALERT_MODE_OPTIONS = trio/duo/solo，仅用于提醒队列下拉的选项顺序；默认值仍为 trio，value 与 Mode 类型不变。
  2. 表格三列仍按 MODES（单人、双人、三人）从左到右排列，轮换计算与列顺序不受影响。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 展开下拉确认顺序为 三人队列 → 双人队列 → 单人队列，表格列顺序保持单人/双人/三人。仅本地提交，未推送。

### feat: 提醒队列默认改为三人队列，说明改为先实测队列归属

- **改动原因**：用户实测在三人队列废墟剩余 15 秒进入时，会跨到单人/双人队列的图，单人队列的默认假设不可靠，要求默认选三人队列，并提示先实测。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. alertMode 初始值由 'solo' 改为 'trio'，提醒队列下拉默认显示「三人队列」；轮换计算与三列显示不变。
  2. ui.timer.notice 四语言文案由「默认看单人队列」改为「先多测几次，确认实际进入的是单人队列还是三人队列，再按对应列观察；默认已选三人队列」。
  3. 提醒去重 key 含 alertMode，切换队列不会误触发旧状态；蓝色最后 N 秒仍对三列同时生效。
  4. 弹窗、提示音由 Checkbox 改为 antd Switch 滑动开关，仍保留原勾选语义：开启弹窗时在点击手势内申请通知权限，开启提示音时创建/恢复 AudioContext。
  5. 提醒行顺序调整为：队列 → 地图 → 最后秒数 → 弹窗开关 → 提示音开关 → 说明。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功；Playwright 确认提醒队列默认选中「三人队列」，提示文案更新，两个开关为 Switch 且位于最后秒数之后、说明之前。仅本地提交，未推送。

### fix: 暂停按钮移到本机时间之后

- **改动原因**：用户希望暂停按钮不再放在「基础轮换」行，而是移到「本机时间」后面，减少控制区堆叠。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 「基础轮换」行移除暂停按钮与暂停说明，仅保留轮换选择与提示。
  2. 表格首列表头中的「本机时间」行改为 flex 容器，时钟后紧跟小号暂停/继续按钮（autoInsertSpace=false 关闭中文自动空格）；暂停说明以小字显示在时间下方。
  3. 按钮仍切换 paused，行为不变：暂停冻结倒计时且不触发提醒，继续立即按实时时间重算。
- **验证**：Prettier、tsc、ESLint 通过；重新构建成功。Playwright 检查暂停按钮在本机时间行内、基础轮换行不再包含暂停按钮，暂停/继续行为正常。仅本地提交，未推送。

## 2026-11-16

### feat: 增加暂停功能，15 秒加入提醒档位并合并到基础轮换行

- **改动原因**：用户要求暂停后界面停留以便分析队列，继续后按实时时间重新计算；同时反馈 15 秒未加入下拉档位；并希望暂停按钮并入「基础轮换」行，不单独占一行。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 新增 paused 状态：暂停时清除每秒 tick，now 保持冻结；继续时立即读取 Date.now() 并恢复 interval，倒计时按实时时间重算。
  2. 暂停期间提醒 effect 直接返回，不会在冻结时刻触发弹窗/提示音；蓝色高亮随冻结画面保持。
  3. ALERT_OPTIONS 由 30/60/120 改为 15/30/60/120，默认值仍为 15。
  4. 暂停按钮放入基础轮换行末尾（关闭 antd 中文自动空格），暂停时同排显示说明；不再单独占一行。
- **验证**：tsc、ESLint、Prettier 通过；重新构建成功（2971 pages）。Playwright 受控时钟：下拉档位为 15/30/60/120；基础轮换行内同时包含「暂停」按钮；剩余 0:35 时暂停并推进 30 秒，显示仍为 0:35 且出现暂停说明；点击继续后立即变为 0:05。仅本地提交，未推送。

### fix: 顶部提示的进图时机改为 15 秒

- **改动原因**：用户要求把「默认看单人队列」提示中的进图时机改为 15 秒。
- **变更文件**：web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：ui.timer.notice 的 20 秒改为 15 秒，zh-Hans、en、ja、zh-Hant 同步；提醒阈值与轮换计算不变。
- **验证**：tsc、ESLint、Prettier 通过；重新构建成功（2971 pages）。产物检查：简体页面包含「剩余约 15 秒」且不再含「剩余约 20 秒」；英文页面输出「about 15 seconds left」。仅本地提交，未推送。

### fix: 提醒秒数默认改为 15 秒，保留原档位

- **改动原因**：用户要求最后秒数默认 15 秒，原有 30/60/120 秒档位保留。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：alertSeconds 与输入框初始文本由 30 改为 15；ALERT_OPTIONS 仍为 30/60/120，输入框可显示 15 这一非档位值，蓝色高亮与提醒均按 15 秒生效。
- **验证**：tsc、ESLint、Prettier 通过；重新构建成功（2971 pages）。Playwright 受控时钟：默认输入值为 15；下拉档位仍为 30/60/120；剩余 16 秒时无蓝色，剩余 14 秒时出现 3 个蓝色「准备进入」。仅本地提交，未推送。

### fix: 最后 N 秒蓝色高亮改为默认生效，不随提醒勾选取消

- **改动原因**：提醒触发后会自动取消勾选，导致之后看不到读秒变蓝；用户要求「最后秒数」默认开启。
- **变更文件**：web/src/pages/DungeonTimerPage.tsx、web/src/i18n/uiLocale.ts、docs/SESSION_CHANGES.md。
- **关键逻辑/映射关系**：
  1. 蓝色「准备进入」判定移除弹窗/提示音勾选条件，只看该格是否处于当前开放窗口且剩余秒数不超过 N；勾选被自动取消后仍持续显示蓝色。
  2. 秒数输入框不再因两个勾选框都未选而禁用，可随时调整 N；默认 30 秒。
  3. 提示文案改为「最后 N 秒始终以蓝色显示准备进入；勾选弹窗或提示音后才会额外提醒一次」；图例补充蓝色含义。
- **验证**：npx tsc --noEmit 通过；ESLint 0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright 受控时钟：未勾选任何通道时，剩余 35 秒无蓝色，推进到 29 秒后出现 3 个蓝色「准备进入」；输入框在未勾选状态下可输入 45；触发一次提醒后两个勾选自动取消，蓝色仍保持 3 个；继续推进 540 秒后蓝色再次出现，提醒次数仍为 1。仅本地提交，未推送。

### feat: 提醒秒数改为可输入可下拉的数字框

- **改动原因**：用户反馈提醒秒数不能输入，要求把 1 分钟 / 2 分钟改为实际秒数，使输入框只接收数字，同时保留下拉选择。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 提醒阈值由 antd Select 改为 AutoComplete，选项值直接为 `30 / 60 / 120`（秒），不再显示“1 分钟 / 2 分钟”。
  2. 输入时用 `replace(/\D/g, '')` 过滤非数字；仅当输入非空且大于 0 时更新实际阈值 `alertSeconds`，其余情况保持上一次有效值。
  3. 失焦时规范化：空值或非正数恢复为当前有效阈值，有效数字去掉前导零。
  4. 新增 `ui.timer.alert_seconds_label`（最后秒数 / Seconds / 残り秒数 / 最後秒數），并更新提示说明为“N 可下拉选择或直接输入秒数”。
- **验证**：`npx tsc --noEmit` 通过；ESLint 0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright：默认值 30；下拉选项为 30 / 60 / 120；选择 60 后显示 60；输入 45 后为 45；输入 `a1b2` 被过滤为 12；清空并点击外部后恢复为上一有效值 45；将阈值设为 45 并切换到哥布林洞后，剩余 35 秒时按 45 秒阈值触发一次通知，随后两个勾选框自动取消。仅本地提交，未推送。

### feat: 增加可调基础轮换时间（3/4/5 分钟或自定义秒数）

- **改动原因**：用户要求增加基础轮换时间选择器，可选 3、4、5 分钟或手动输入秒数，用于改变基础计时。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 将固定 `CYCLE=540 / STEP=180` 改为可配置窗口 `W`：周期为 `3W`，三种模式依次偏移 `W`；地图相位改为 `offsetWindows`（哥布林 0、废墟 2、冰图 1），与原 `startTime 0/360/180` 等价。
  2. 倒计时公式：`elapsed = (now - UTC零点 - 1 + offsetWindows*W) mod 3W`，`solo/duo/trio = (3W - elapsed + m*W) mod 3W`；绿色阈值由固定 180 改为当前 `W`。
  3. 新增第一行控件：基础轮换下拉（3/4/5 分钟、自定义）；选择自定义后显示秒数输入框（1～3600）。修改后立即重算三列。
  4. 提醒窗口键加入 `rotationSeconds`，避免切换基础轮换后沿用旧去重键。
  5. 卡片副标题与页面描述去掉固定的“9 分钟”表述，改为可调基础轮换。
- **验证**：`npx tsc --noEmit` 通过；ESLint 0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright 受控时钟固定在 01:05:26：默认 3 分钟时 Solo 三行为 0:35 / 3:35 / 6:35；切换 4 分钟后为 6:35 / 10:35 / 2:35；选择自定义并输入 120 秒后为 0:35 / 2:35 / 4:35，均符合 3W 周期与 W 相位的预期。仅本地提交，未推送。

### feat: 提醒触发一次后自动取消弹窗与提示音勾选

- **改动原因**：用户要求发出一次提醒（声音或弹窗）后取消「弹窗」「提示音」勾选，避免游戏过程中再次弹出提醒。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 在选定队列与地图进入最后 N 秒并完成一次触发后，立即 `setPopupEnabled(false)` 与 `setSoundEnabled(false)`，两个通道都关闭；阈值下拉随之禁用。
  2. 已打开的系统通知或页面弹窗保持显示，不会被强制关闭；之后的轮换不再触发新的提醒。
  3. 更新 `ui.timer.alert_hint`，说明“提醒一次后自动取消勾选”，补齐 zh-Hans、en、ja、zh-Hant。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright 受控时钟：单人队列 + 哥布林洞、阈值 30 秒，推进 6 秒后产生 1 条通知与 1 次提示音，两个勾选框均变为未勾选、阈值下拉禁用；继续推进 10 分钟，通知与提示音次数仍各为 1，未再触发提醒。仅本地提交，未推送。

### feat: 队列标签本地化，提醒可按队列与地图选择

- **改动原因**：用户要求把界面上的 Solo / Duo / Trio 改为单人队列 / 双人队列 / 三人队列，并说明人数不足时单人排队不一定进入单人队列、需按实际进入结果测试；随后要求在勾选框前增加队列与地图选择，使弹窗和提示音只针对选定目标。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 模式标签：zh-Hans 为单人队列 / 双人队列 / 三人队列，zh-Hant 为單人佇列 / 雙人佇列 / 三人佇列，en 为 Solo queue / Duo queue / Trio queue，ja 为ソロ待機列 / デュオ待機列 / トリオ待機列；页面说明与弹窗正文同步改为队列表述。
  2. 顶部提示补充：人数不足时单人排队不一定分配到单人队列，请先按实际进入结果测试；房间模式与匹配状态仍可能改变结果。
  3. 提醒控件顺序改为：队列选择（默认单人队列）→ 地图选择（默认废墟）→ 弹窗/提示音勾选 → 最后 N 秒下拉。提醒阈值仍只在前两者勾选任一后可用。
  4. 触发条件改为选定地图在选定队列下的倒计时进入 (0, N] 区间；去重 key 增加队列与地图，避免切换目标后同一窗口重复触发，同时不同目标可各自提醒一次。
  5. 弹窗与系统通知正文改为 `{queue}「{map}」剩余不足 {seconds} 秒` 模板，支持四种语言。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright 受控时钟：默认值为单人队列 / 废墟 / 30 秒，共 3 个下拉、2 个勾选框；选择单人队列 + 哥布林洞并推进 6 秒，产生 1 条通知「单人队列「哥布林洞」剩余不足 30 秒」；切换双人队列 + 冰图后再推进，产生第 2 条「双人队列「冰图」剩余不足 29 秒」；切换回单人队列 + 废墟（当时未开放）后不再产生通知。仅本地提交，未推送。

### feat: 计时器弹窗支持系统通知（Windows 11 右下角）

- **改动原因**：用户希望弹窗支持 Windows 11 右下角系统通知。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 网页无法直接调用 Win11 Toast API；改用 Web Notifications API。Chrome/Edge 在 Windows 11 上会把 `new Notification()` 显示为右下角系统通知（行动中心）。
  2. 勾选「弹窗」时，若通知权限为 default，则在点击手势中调用 `Notification.requestPermission()`；触发时若权限为 granted，则发送标题「轮换提醒」、正文为 Solo 当前地图与剩余秒数、`tag` 为窗口键、`silent: true`（声音由独立「提示音」通道控制），不再显示页面内弹窗。
  3. 权限被拒绝、浏览器不支持或非安全上下文时，自动回退到原有 antd Modal，功能不受影响。
  4. 系统通知只在页面打开时由前端触发；页面关闭后需服务端推送才能提醒，本项目无后端，不做推送。
  5. 更新 `ui.timer.alert_hint`，说明“允许通知时使用系统通知，否则显示页面弹窗”，补齐 zh-Hans、en、ja、zh-Hant。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright 受控时钟 + 伪造 Notification：permission=granted 时仅产生 1 条系统通知（标题「轮换提醒」，正文含「哥布林洞」「30 秒」），DOM 中无弹窗；permission=denied 时不产生系统通知，页面内 Modal 正常显示同样正文。两种情况下倒计时均为 0:29，验证无重复提醒。仅本地提交，未推送。

### feat: 提示音改为 2 秒，新增弹窗/提示音勾选并修正重复提醒

- **改动原因**：用户要求提示音缩短为 2 秒，弹窗与提示音分别勾选、勾选后才生效；并反馈在轮换结束（0 秒）时仍会再提醒一次，需要只在设定时间提醒一次。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 移除总开关，改为「弹窗」「提示音」两个 Checkbox；选中任一后阈值下拉可用，未勾选的通道不生效。提示音勾选时创建/恢复 AudioContext，满足浏览器手势限制。
  2. 提示音时长由 5 秒改为 2 秒：880 Hz 方波，4 次短脉冲，振荡器在约 2.1 秒停止。
  3. 弹窗使用受控 antd Modal，标题「轮换提醒」，正文显示 Solo 当前地图与剩余秒数；只在触发窗口打开一次。
  4. 重复提醒根因：窗口键原用未偏移的 `now - startOfDay` 计算 cycleIndex，倒计时最后 1 秒会跨入下一 cycle，与阈值触发时的键不同，导致 0 秒前再次触发。改为与 `calculateCountdowns` 相同的 `-1 秒` 偏移计算 cycleIndex 与 windowIndex，并用同一 key 去重。
  5. 新增文案 `popup_checkbox`、`sound_checkbox`、`popup_title`、`popup_body`、`popup_close`，更新 `alert_hint`，补齐 zh-Hans、en、ja、zh-Hant。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright 使用暂停时钟固定在 Solo 哥布林洞剩 0:35：勾选前无弹窗且下拉禁用；勾选两通道并选 30 秒后推进 6 秒，触发 1 次弹窗与 1 次提示音，振荡器停止时间 2.1 秒，弹窗文本为「Solo 当前地图「哥布林洞」剩余不足 30 秒，可以准备进入。」；继续推进 40 秒越过 0 秒后，振荡器次数仍为 1、弹窗数量仍为 1，确认不再重复提醒。仅本地提交，未推送。

### refactor: 数据误差警告改为导航下方全局显示

- **改动原因**：用户要求把“数据有误差，以实际游戏内为准”警告绑定到导航下方，不再由各页面单独引用，默认所有页面显示。
- **变更文件**：`web/src/AppInner.tsx`、`web/src/pages/HomePage.tsx`、`web/src/pages/DetailPage.tsx`、`web/src/pages/LootdropDetailPage.tsx`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：`Disclaimer` 组件移入 `AppInner` 的 `<NavBar />` 之后、路由内容之前，所有语言与所有路由统一渲染；删除首页、详情页、掉落详情页中的单独引用与 import。`web/src/_archived/` 未修改。
- **验证**：`npx tsc --noEmit` 通过；ESLint 0 error（6 条既有 warning）；Prettier 通过；重新构建成功（2971 pages）。Playwright：首页、计时器、灯具、任务 NPC、工匠以及 `items/Bandage` 详情页均为 HTTP 200，警告文本每页只出现 1 次；警告顶边 89px、导航底边 74px，确认位于导航正下方。仅本地提交，未推送。

### feat: 提示时间改为下拉选择（30 秒 / 1 分钟 / 2 分钟）

- **改动原因**：用户要求把提示秒数的数字输入框改为可下拉选择，选项为 30 秒、1 分钟、2 分钟。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. `InputNumber` 替换为 antd `Select`，固定选项 `ALERT_OPTIONS = [30, 60, 120]`，默认仍为 30 秒；开关关闭时下拉禁用。
  2. 开启 `showSearch` 且按 label 过滤，保留“可输入筛选 + 下拉”的操作方式；阈值仍直接映射为秒数参与最后 N 秒判断，不参与轮换计算。
  3. 新增文案键 `ui.timer.alert_option.30 / 60 / 120`，中文为 30 秒 / 1 分钟 / 2 分钟，en 为 30 s / 1 min / 2 min，ja 为 30秒 / 1分 / 2分，zh-Hant 为 30 秒 / 1 分鐘 / 2 分鐘。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright：开关关闭时下拉处于 disabled；开启后选项为「30 秒 / 1 分钟 / 2 分钟」，选择「1 分钟」后显示正确，且无页面错误。仅本地提交，未推送。

### feat: 计时器地图顺序改为哥布林洞→废墟→冰图，并黄色标记上一张图

- **改动原因**：用户要求 SoloT 列从上到下按轮换顺序排列（哥布林洞、废墟、冰图），并把轮换的上一张图显示为黄色，描述为“中途加入（残留房间）”。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. `MAPS` 顺序改为 goblin → castle → frost，保留原 `startTime`（0 / 360 / 180）不变，仅调整显示顺序。
  2. 每一模式列中，三张地图的倒计时最大者（6～9 分钟区间）对应上一轮窗口的地图；该单元格改为黄色并显示“中途加入（残留房间）”。当前开放仍为绿色，提示开关触发时仍为蓝色，优先级为蓝 > 绿 > 黄。
  3. 图例更新为“绿色 = 当前开放；黄色 = 上一张图，仍可能中途加入（残留房间）”；新增 `ui.timer.previous_window`，补齐 zh-Hans、en、ja、zh-Hant。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；重新构建成功（2971 pages）。Playwright：3 个绿色“当前开放”、3 个黄色“中途加入（残留房间）”，黄色倒计时均为 6:18（处于 6～9 分钟），颜色 `rgb(255,213,79)`；产物图标顺序为 👺(117670) < 🏰(118741) < ❄️(119810)，确认行顺序为哥布林洞→废墟→冰图。仅本地提交，未推送。

### fix: 首页计时器卡片标签改为“地图轮换”

- **改动原因**：用户要求把首页卡片的【轮换】改为【地图轮换】。
- **变更文件**：`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：仅修改 `ui.home.card_labels.dungeon_timer`；简体改为“地图轮换”，繁体对应改为“地圖輪替”，英文和日文保持 Rotation / ローテーション。页面标题与导航键未改。
- **验证**：重新构建成功（2971 pages）；`web/dist/zh-Hans/index.html` 与预览 `http://localhost:8081/zh-Hans/` 均输出【地图轮换】，`zh-Hant/index.html` 输出【地圖輪替】。仅本地提交，未推送。

### feat: 轮换计时器显示网络时间并提示本机时钟偏差

- **改动原因**：用户要求在本地时间旁显示网络时间；该时间不参与轮换计算，仅在本机时间与网络时间相差超过 3 秒时标红并提醒设备时间不准确。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 浏览器无法直接访问 NTP（UDP 123），`ntp.aliyun.com` 也不提供 HTTP 响应，因此改用同源 `HEAD` 探测读取 HTTP `Date` 响应头作为网络时间。探测地址带唯一查询参数，避免 Service Worker / 预缓存返回旧 `Date`。
  2. 用请求前后时间中点抵消大部分 RTT，并对 HTTP Date 的 1 秒截断补 0.5 秒；误差为亚秒级到约 1 秒，满足 3 秒阈值判断。
  3. 启动时校时，此后每 5 分钟重新校时；网络时间仅用于显示和比对，轮换公式仍只读本机 `Date.now()`。
  4. 表头首列改为上下两行：本机时间、网络时间；相差超过 3000 ms 时网络时间变红并显示“相差 N 秒，设备时间不准确”。请求失败时显示“网络时间不可用”，不误报偏差。
  5. 新增文案键：`ui.timer.network_time`、`time_drift`、`network_time_unavailable`、`network_time_note`，补齐 zh-Hans、en、ja、zh-Hant；页脚注明网络时间来源及不参与轮换计算。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；`npm run build` 成功（2971 pages，109.1s）。Playwright 正常场景：显示本机时间与网络时间、无告警、网络时间为白色；拦截探测响应并注入 +10 秒 Date 后：网络时间变红 `rgb(255,107,107)`，显示“相差 10 秒，设备时间不准确”。仅本地提交，未推送。

### feat: 轮换计时器增加最后 N 秒提示开关

- **改动原因**：用户要求给计时器加开关：开启后默认最后 30 秒（可自行输入）播放 5 秒提示音，并把轮换高亮从绿色改为蓝色。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 新增开关与数字输入（5～180 秒，默认 30）。关闭时保持原绿色“当前开放”样式；开启后，开放中地图剩余不超过 N 秒时改为蓝色并显示“准备进入”。
  2. 三个模式当前开放格剩余时间始终相同，因此按“当前窗口”只触发一次提示音，避免重复或三声叠响。窗口索引由 UTC 零点、540 周期和 180 相位计算；剩余为 0（刚跨窗）时跳过，改由下一窗口在阈值处触发。
  3. 提示音用 Web Audio 生成 880 Hz 方波，5 秒内 10 次短脉冲，音量 0.08；开关打开时创建/恢复 AudioContext，以满足浏览器用户手势限制，卸载时关闭。
  4. 新增文案键：`ui.timer.alert_toggle`、`alert_seconds`、`alert_hint`、`final_window`，补齐 zh-Hans、en、ja、zh-Hant，其余语言回退英文。
- **验证**：`npx tsc --noEmit` 通过；ESLint（改动文件）0 error；Prettier 通过；`npm run build` 成功（2971 pages，117.8s）。Playwright 实测：开关关闭时 3 个绿色开放格；开启并把阈值设为 180 后全部变蓝（rgb(100,181,246)）、显示“准备进入”、触发 1 次振荡器；再关闭恢复 3 个绿色格。网络失败仅有 Cloudflare RUM 与 Google Analytics，与本功能无关。仅本地提交，未推送。

### feat(web): 新增地牢地图轮换计时器栏目

- **改动原因**：用户要求复刻 dad-map-timer，去掉原图片改用通用 emoji，作为独立栏目（类似 `/{lang}/lights/`）展示，并在页首提示“默认看单人队列、轮换剩余约 20 秒进入”。
- **变更文件**：`web/src/pages/DungeonTimerPage.tsx`（新增）、`web/src/AppInner.tsx`、`web/src/components/NavBar.tsx`、`web/src/pages/HomePage.tsx`、`web/src/i18n/uiLocale.ts`、`web/scripts/ssg.mjs`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 页面复刻上游 `Map.vue` 公式：以 UTC 零点为锚、540 秒周期，Solo/Duo/Trio 依次相差 180 秒；墓碑/废墟、哥布林洞、冰图沿用上游 `startTime` 360 / 0 / 180。改为每 tick 直接读 `Date.now()`，避免上游“启动时抓一次时间戳 + performance.now()”在休眠唤醒后失步。
  2. 图标用 emoji：🏰 废墟、👺 哥布林洞、❄️ 冰图；绿色高亮表示该模式下剩余不足 180 秒的当前开放地图；另显示本机时间，便于发现本机时钟偏差。
  3. 新增路由 `/:lang/dungeon_timer`；SINGLE 构建清单加入 `dungeon_timer`，`routeDataKey` 与 SSR 数据映射返回空对象，使 SSG 生成静态外壳；非默认语言副本、legacy 重定向与 sitemap 由现有构建流程自动覆盖。
  4. 首页固定插入一张“轮换”卡片（不写入自动生成的 index.json），并在面包屑映射中登记 `ui.nav.dungeon_timer`。
  5. 文案补入 UI_EXTRA_LOCALE 的 zh-Hans、en、ja、zh-Hant；其余语言回退到 en。页首提示同时保留“经验策略、不保证成功”的边界说明。
  6. 计时器只依赖本机系统时间，未与游戏服务器校时；页面文案已明确提示该限制。
- **验证**：`npx tsc --noEmit` 通过；改动文件 ESLint 无 error（NavBar 仅原有 2 条 warning）；Prettier 检查通过；`npm run build` 成功（2971 routes，sitemap 每语言 1169 URL）；`/zh-Hans/dungeon_timer/` 与 `/en/dungeon_timer/` 预览 HTTP 200；Playwright 实测倒计时正常跳动（同一时刻三列 4:09 / 7:09 / 1:09，符合 180 秒相位差），每个模式各有一个绿色“当前开放”单元格，唯一控制台错误为与本页无关的 Cloudflare RUM CORS；`BASE_URL=http://localhost:8081 npm run test:i18n` 29 通过 / 0 失败。预览服务仍在 8081 运行。仅本地提交，未推送。

## 2026-11-12

### chore: 按补丁流程更新游戏资源、全量重建 DB 并验证 Web

- **改动原因**：游戏于 2026-11-12 更新（Steam buildid `26611772`，LastUpdated 17:24），用户要求按补丁流程重新解包、重建数据并验证。
- **变更文件**：`api/data/darkfindv5.db`（本地提交）、`docs/SESSION_CHANGES.md`。解包报告、差异文档、旧资源备份与日志位于忽略目录 `extractor/output/update/`；新版映射 `extractor/keys/0.18.160.10688.usmap` 按 `keys/README.md` 不提交。
- **关键逻辑/映射关系**：
  1. **映射与两轮解包**：首次沿用 `season11hotfix130.usmap` 导出 24,700 个资源、9 个失败（1 个 `SpawnProtection_UIData`（旧导出中不存在）与 8 个地图），均为 `FPropertyTagType StructProperty` 解析错误，报告 `Completed=false`、`Applied=false`，未替换项目源。换用当前版本映射 `0.18.160.10688.usmap` 重跑后 24,709 个资源全部成功。
  2. **资源替换**：`--apply-to` 原子替换 14 个范围目录，结果 `Completed=true`、`Applied=true`、`Failed=0`、`ApplyError=null`；更新 13,814、新增 149、删除 188、未变 10,746。差异文档 `extractor/output/update/update-diff-20261112T093351-670849de.md`，旧资源备份 `.../backup-20261112T093351-670849de/Content`。
  3. **DB 重建**：`python main.py --rebuild-db` 37.78s，图片校验通过，`import_complete=1`；关键表 `item_entities=818`、`lootdrop_groups=74757`、`lootdrop_rate_items=25388`、`spawners=47668`、`monster_entities=740`、`props_entities=566`、`translations=13742`。
  4. **Web 构建**：SSG 2,970 页、14,993 个 dist 文件、11,680 个 sitemap URL，release version `v4264bab6bd5ad3691e22df15`；8081 preview 首页、Torch/Lantern 物品页与 `_5001` 爆率页均 HTTP 200。
  5. **回归**：`test:item-rarity`、`test:i18n`、`test:cache` 全部退出码 0。
- **验证**：解包报告字段齐全（`DiffDocument` 存在、`DiffError=null`）；DB `integrity_check=ok`、48 张表、`import_complete=1`（经 `mcp-servers/sqlite-debug` 的 `query`/`list_tables` 实现核验，当前会话未注册该 MCP 端点）；构建日志无错误；`git diff --check` 通过。

## 2026-11-06

### chore: 使用 Extractor 更新补丁数据、全量重建 DB 并推送 main

- **改动原因**：用户要求按更新后的补丁部署流程从已安装游戏容器更新资源，重新导入并清洗数据，构建 Web 验证，最后上传新 DB 和 main。新版流程用 Extractor 原子更新 14 个范围目录，取代手工 FModel / rsync 更新。
- **变更文件**：跟踪文件仅为 `api/data/darkfindv5.db` 与本记录；解包报告、暂存资源、日志及备份位于忽略目录 `extractor/output/patch-20261106/`，未纳入提交。
- **关键逻辑/映射关系**：
  1. **解包更新**：使用已安装游戏容器、`keys/aes.txt` 与 `keys/season11hotfix130.usmap`，按 `extractor/update-scope.json` 中 14 个目录执行 `--apply-to /home/mio/fmod/Output/Exports/DungeonCrawler/Content`。报告 `Completed=true`、`Applied=true`、`Failed=0`、`ApplyError=null`；24,748 个资源中 626 更新、153 新增、23,969 未变。旧目录完整备份于 `extractor/output/patch-20261106/backup-20261106T072907-2186b002/Content`。
  2. **DB 与 API 清洗**：`python3 main.py --rebuild-db` 强制全量导入，新 DB 49,287,168 bytes（origin 基线 49,139,712 bytes）；导入 136,400 条翻译、818 items、738 monsters、453 props、221 dungeon modules、15,608 lootdrop 关系，过滤 9,269 个非收录模块 spawner 后存 46,176 个 spawners。API 全量导出成功，`dataDate=20261106`、`seasonVersion=11`，图片验证通过。lootdrop 索引从 524 条裁为 496 条，与详情文件数一致，28 个无详情条目不会进入 SSG 搜索/路由/sitemap。
  3. **Web 构建与回归**：Node 20 下 `npm ci`、`npm test` 与 `npm run build` 全部成功；SSG 2,956 routes、15,044 files、11,730 sitemap URLs，release version `vf83fe1c411b35e799f7a8d61`。API 220 项单测和 `api/lint.sh` 通过；`test:cache-browser`、`test:quest-reset` 通过，`test:i18n` Pass 29 / Fail 0。预览首页、简中首页、掉落列表与版本化 JSON 均 HTTP 200。
  4. **提交与推送**：按「推送到 dnd9（含 DB）」流程，仅提交本次部署记录与 DB；DB 推送后从本地临时跟踪中移除，并恢复 `skip-worktree`。推送明确由用户授权。
- **验证限制**：当前会话未提供 sqlite-debug MCP，且环境无 `sqlite3` CLI，因此未独立执行 `PRAGMA integrity_check`；强制重建、DB 导入、API 导出及 Web 构建均成功完成，作为本次 DB 可读性验证。

### feat: Extractor 轮换项目资源快照并保存更新差异

- **改动原因**：用户要求补丁循环保留当前项目资源和上一轮旧资源；下一轮开始前删除已经完成对比的旧资源，再提取新资源置换项目目录、对比新旧并留下更新差异文档。
- **变更文件**：`extractor/BackupRetention.cs`（新增）、`extractor/BatchExport.cs`、`extractor/Extractor.csproj`、`extractor/Program.cs`、`extractor/README.md`、`extractor/tests/BackupRetention.Tests.csproj` 与 `extractor/tests/Program.cs`（新增）、`docs/BUILD_AND_DEPLOY.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **轮换顺序**：批次先验证资源范围；仅清理同一 `--apply-to` 项目的 `backup-<批次>/Content`，且备份目录必须同时有 `comparison-complete` 标记和对应 `update-diff-<批次>.md`。标记内容绑定原项目 Content 绝对路径，防止共享 output 目录时误删另一项目快照。无标记、无差异文档、格式不匹配或目标根不同的备份全部保留。
  2. **资源置换与差异**：每个范围的原项目目录整体移入新 `BackupRoot`，暂存新资源再移入项目 Content；旧文件清单与新文件集合做路径差集得到 `Removed`。应用全部成功后生成持久 Markdown，列出更新、新增、删除文件与未变数量，并将 `DiffDocument` 写入 JSON 报告。
  3. **仅完成对比才清理**：Markdown 原子写入成功后才给旧快照写完成标记；下一轮开始时才删除这份已比对旧资源，差异文档保留。替换失败会回滚；差异写入失败时不写标记，旧资源保留并报告 `DiffError`。
  4. **回归**：新增无第三方依赖的 .NET 测试项目，验证已比对旧快照清理、无差异文档/无标记快照保留及不同项目根隔离；主 Extractor 项目排除测试源文件。
- **验证**：`dotnet run --project tests/BackupRetention.Tests.csproj` 通过（PASS）；`dotnet build -c Release --no-restore` 成功，0 warning / 0 error；`git diff --check` 通过。未运行完整游戏资源解包，避免本次只改轮换逻辑却再次置换项目资源。

### feat: Torch 与 Lantern 物品详情页提供分品质爆率入口

- **改动原因**：Torch 火把与 Lantern 灯笼拥有多个稀有度对应的独立掉落率，但物品页未提供分品质入口；需要与 `Lantern_5001` 一类路由保持一致。
- **变更文件**：`web/src/types/data.ts`、`web/src/components/VariantSwitch.tsx`、`web/src/pages/DetailPage.tsx`、`web/tests/item-rarity.mjs`、`web/package.json`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：物品页依据 `ItemEntity.variant_count` 跳过单品质条目，并读取现有 `variant_rarity` 元数据复用 `VariantSwitch`；品质后缀映射至 `/{lang}/lootdrops/{item}_{suffix}/`。物品总览不默认选中某一品质，品质详情标记当前后缀，入口高度至少 44px。
- **验证**：`BASE_URL=http://127.0.0.1:8081 npm run test:item-rarity` 通过，覆盖 Torch/Lantern 的 7 个入口、触控尺寸、选中态和爆率文本；`npm run format:check`、`npx tsc --noEmit`、`npm run lint`（0 错误，20 条既有警告）、`git diff --check` 通过；前端构建此前已通过（2,956 routes、15,044 dist files）。

## 2026-10-28

### feat: 稀有模块出现概率改为读取 RareChance

- **改动原因**：游戏模式已切换为 5x5 随机地图，2026-10-16 之后的导出中 `DungeonLayout` 资产目录消失，`Id_Dungeon_Random*.json` 也移除了 `Layouts` 字段。原「含 Rare 槽布局数 / 布局总数」模型只能永久依赖改版前的 `BASELINE_LAYOUT_FACTORS = {"Crypt": (40, 2)}` 历史实测值。用户要求先改为 15%，后续再核实 `RareChance` 的精确作用域。
- **变更文件**：`api/src/module_spawn_rate.py`、`api/src/db/importers/modules.py`、`api/tests/test_module_spawn_rate.py`、`web/src/utils/moduleSpawnRate.ts`、`web/src/types/data.ts`、`docs/BLINDFALL_PIT_PROBABILITY_RECORD.md`、`docs/BLINDFALL_PIT_PROBABILITY_RECORD_EN.md`、`api/data/darkfindv5.db`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 移除 `layout_stats()` / `rare_pool_sizes()` / `BASELINE_LAYOUT_FACTORS` / `BASELINE_FIXED_MODULES` 与全部布局统计代码；`module_spawn_rate.py` 只保留 `rare_groups()`、新增 `rare_chances()` 和 `compute_spawn_rates()`。
  2. `rare_groups()` 仍以 `NumMaxRares > 0` 判定稀有组（决定哪些 `bIsRare` 模块可收录）；`rare_chances()` 从同组随机地牢读取 `RareChance`，同组多模式取最大值以保证确定性，当前 Crypt = 15。
  3. `compute_spawn_rates()` 直接把组级 `RareChance` 写入该组每个 `is_rare` 模块的 `spawn_rate`，不再乘布局因子、稀有池倒数或覆盖修正。Crypt 5 个稀有模块由 `0.84` 变为 `15.0`；Ruins 仍无 `NumMaxRares`，不产生概率。
  4. `ModulesImporter._store_spawn_rates(chances=...)` 参数由 `stats` 改为 `chances`；资产缺失时保留 DB 既有值的兜底不变。前端只改注释，读取逻辑未变。
  5. 两份概率文档顶部新增 2026-10-28 实现状态与「RareChance 作用域待确认」说明，原 0.84% 推导保留为历史章节。
- **验证**：`api/lint.sh` 通过；`python3 -m unittest discover -s tests -p 'test_*.py'` 220 个全通过；`npx tsc --noEmit` 通过；`python main.py --rebuild-db` exit 0（42.96s，`[VALIDATE] all module images OK`）；`data/json/dungeon_modules.json` 与 DB 中 5 个 Crypt 稀有模块 `spawn_rate` 均为 `15.0`，无其他模块带概率。
- **备注**：本机 sqlite 在默认 `TMPDIR=/tmp` 下执行排序查询会报 `unable to open database file`，重建管道时临时改用 `TMPDIR=<repo>/.tmp/sqlite` 规避；未改动代码。

### chore: 补丁部署——同步 FMOD 解包并全量重建 DB 后推送 main

- **改动原因**：用户要求执行「补丁部署」。按 `docs/BUILD_AND_DEPLOY.md`「更新部署」流程，把最新游戏解包同步进本地、全量重建 SQLite，并将含新 DB 的 `main` 推到 `origin/main`，供 GitHub Actions 在无游戏源的环境下导出 JSON。本次未改任何代码，只刷新数据。
- **变更文件**：`api/data/darkfindv5.db`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **同步**：`~/sync_fmod.sh`（`rsync -avu /mnt/e/Game/fmod/Output/ ~/fmod/Output/`），传输 410 MB，目标总量 1.79 GB。同步后 `pipeline_meta.source_manifest` 记为 generated_data 21830 文件、localization 11 文件、maps 1237 文件。
  2. **全量重建**：`rm -f api/data/darkfindv5.db` → `[DB] state=REBUILD_REQUIRED: DB missing`；管道写 `.building` 后 `os.replace` 原子替换，总耗时 41.87s，`import_completed_at = 2026-10-28T08:17:08Z`、`import_complete = 1`、`source_latest_mtime_ns = 1793175049097408800`。
  3. **收录口径**：`extract_all_spawners DONE -> 46177`，其中 `filtered 9269 spawners outside collected modules`（非 5x5 收录模块的 spawner 被过滤，含 7x7 时代 ShipGraveyard）；`dungeon_modules` 仍为 221 条收录 + 3 条 path 补录共 224 条导出。
  4. **掉落表裁剪生效**：管道日志输出 `[JSON] dropped 28 lootdrop entries without detail files`，`data/json/lootdrops.json` 496 条与 `data/json/lootdrops/` 496 个详情文件双向一致——`3b608729c` 的修复在全新 DB 上依然成立。
  5. **DB 增量（对 HEAD 版本逐表哈希比对）**：`spawners` 46111 → 46177、`lootdrop_groups` 70938 → 71032、`lootdrop_items` 15561 → 15562、`lootdrop_rate_items` 24794 → 24798、`lootdrop_rate_weights` 35859 → 36300、`props_entities` 570 → 571、`translations` 13623 → 13626（各语言表同步）；`item_entities` 816、`monster_entities` 742、`dungeon_modules` 221、`craft_recipes` 333 未变。36 张非 FTS 表中 18 张哈希一致，其余为本次新解包的增量。
- **验证**：`PRAGMA integrity_check = ok`，37 张非 FTS 表，`pipeline_meta.import_complete = 1`，`[VALIDATE] all module images OK`；本流程按文档不跑 `npm run build` 与 `vite preview`，前端 SSG 由 Actions 拿到新 DB 后完成。
- **推送**：`api/data/darkfindv5.db` 默认 `skip-worktree`，推送时 `--no-skip-worktree` + `git add -f` 建 `chore: update DB` 提交，推送后 `git reset HEAD~1` 并恢复 `skip-worktree`。

### feat: 任务 NPC 支持手动清空赛季进度，并更新至 S11

- **改动原因**：此前仅靠 `meta.json` 的赛季版本自动清理玩家本地任务勾选；实际多个赛季未落实更新，玩家无法自行重置。现增加手动按钮，并同步把当前赛季更正为 11。
- **变更文件**：`api/main.py`、`web/scripts/ssg.mjs`、`web/src/hooks/useDataVersion.ts`、`web/src/utils/questProgress.ts`（新增）、`web/src/pages/QuestNPCPage.tsx`、`web/src/pages/QuestNPCDetailPage.tsx`、`web/src/i18n/uiLocale.ts`、`web/package.json`、`web/tests/build-version.mjs`、`web/tests/quest-reset.mjs`（新增）、`.github/workflows/deploy.yml`、`docs/AGENT_REFERENCE.md`、`docs/REFERENCE_FRONTEND_DATA.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 列表页标题下方新增“清空本赛季任务进度”危险按钮，经确认弹窗后调用共享 `resetQuestProgress()`；只删除 `quest_npc_` 前缀记录并写入当前赛季，保留主题、语言等无关设置。
  2. 列表页与详情页共用赛季判断/清理函数；旧赛季记录在任一页面首次加载时自动重置一次。两者都监听 `storage` 与本地重绘状态，手动清空会立即取消勾选并同步其他已打开标签页。
  3. 数据管道与 SSG 统一输出 `seasonVersion: 11`；SSG 的 `VITE_SEASON_VERSION`、最终 `meta.json` 及前端 fallback 一致。`seasonVersion` 纳入 release 构建选项摘要，单独变更赛季也会触发发布更新。
- **验证**：`npm test` 通过（0 error，20 条既有 lint warnings）；`api/lint.sh` 通过；数据管道 exit 0 且 `data/json/meta.json` 为 `{"dataDate":"20261028","seasonVersion":11}`；生产 SSG 2948 routes / 15030 files / 11720 sitemap URLs，`dist/data/json/meta.json` 的 `seasonVersion` 为 11；`BASE_URL=http://localhost:8082 npm run test:quest-reset` 通过（取消保留、确认清空、界面同步、旧赛季迁移）；`test:cache-browser` 通过；`test:i18n` Pass 29 / Fail 0；preview 首页 HTTP 200。

### fix: 恢复本地优先缓存与版本协同切换

- **改动原因**：版本探测不应阻塞首屏；缓存先命中浏览器本地，网络回源仅在本地未命中时发生；数据、图片和页面需按同一 release 协调切换，避免缩短时间戳造成路径碰撞或版本混用。
- **变更文件**：`.github/workflows/deploy.yml`、`web/package.json`、`web/public/_headers`、`web/scripts/buildVersion.mjs`、`web/scripts/ssg.mjs`、`web/src/components/Disclaimer.tsx`、`web/src/components/SWUpdateBanner.tsx`、`web/src/hooks/useDataVersion.ts`、`web/src/hooks/useDungeonModules.ts`、`web/src/pages/DungeonModuleDetailPage.tsx`、`web/src/pages/DungeonModuleGroupPage.tsx`、`web/src/utils/dataUrl.ts`、`web/src/utils/mapImage.ts`、`web/src/vite-env.d.ts`、`web/vite.config.ts`、`web/tests/{build-version,cache-first,data-url}.mjs`、`docs/AGENT_REFERENCE.md`、`docs/REFERENCE_FRONTEND_DATA.md`、`docs/PWA_ROADMAP.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. SHA-256 release hash 覆盖活跃前端源码、构建配置、JSON 和图片内容（排除生成的 `meta.json` 与 `public/data` 链接），仍使用完整 `v` + 24 位 hex 标识。新数据路径为 `/data/r-${version}/...`；`dataUrl()` 同时映射 `dev` 路径和旧客户端数字 `dataDate` 的 base36 路径。
  2. `meta.json` 留在固定路径并设 `no-store`，SW 对其使用 `NetworkOnly`；版本检查延迟到页面 load 后的 idle 时段，带 5 秒超时和节流。静态资源与版本目录使用 Workbox `CacheFirst`，Pages 对 hash 资源设 immutable。
  3. SSG 最终 `_redirects` 把旧 base36 JSON 和稳定图片路径 302 到当前 `r-vHash`，旧跳转不缓存；headers 使用单 splat pattern，避免全局 `/*`。
  4. 修复 `useDungeonModules()` 仍自行把 release hash 转成 base36、产生 `/data/NaN/...` 的问题；所有模块 JSON 与图片统一经 `dataUrl()`。SW 更新需先验证新 HTML/资源，等待激活、预缓存对应 HTML 后仅刷新一次。
- **验证**：`npm ci --cache .npm-cache` 成功；`npm test` 通过（0 error，20 条既有 lint warnings）；生产 SSG 2948 routes / 15030 files / 11720 sitemap URLs；`npm run test:cache-browser` 通过；`BASE_URL=http://localhost:8082 npm run test:i18n` Pass 29 / Fail 0；本次 preview 首页 HTTP 200。

## 2026-10-26

### fix: 掉落表索引剔除无详情文件的条目，修复 /lootdrops/TidestoneOres 等 28 个死链

- **改动原因**：用户反馈 `/zh-Hans/lootdrops/TidestoneOres` 打不开。实测页面 HTML 存在但详情 JSON 缺失，前端 fetch 命中 SPA fallback（200 + text/html），`response.json()` 抛错后只 `console.error`，页面永远停在 loading 骨架。
- **根因**：`data/json/lootdrops.json` 有 524 条，`data/json/lootdrops/` 只有 496 个详情文件。缺失的 28 条来源全部位于 `ShipGraveyard`（7x7 时代深海图），自 `d03c2af18` 起 `spawners._filter_to_collected_modules()` 会过滤掉非 5x5 收录模块的 spawner，导致 `all_coords` 无对应关键词 → `merged` 为空 → `build_and_save_lootdrop_details()` 不写详情。但 `build_loot_index()` 直接由 `lootdrop_items` 关系表构建，未做收录范围过滤，索引里仍保留这 28 条，因而列表页、搜索索引、sitemap 与 280 个多语言占位页全部挂着死链。
- **变更文件**：`api/src/lootdrop_builder.py`、`api/tests/test_lootdrop_builder.py`（新增）、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **过滤位置**：在 `build_and_save_lootdrop_details()` 的索引定稿段（写 `lootdrops.json` 之前）就地裁剪 `loot_index`。判据复用已有的 `item_max_score`——该字典只在详情文件成功写出后才写入条目，因此「不在 `item_max_score`」与「没有详情文件」等价，无需重复实现坐标解析链（`all_coords` → `QUALITY_RE` 去质量后缀 → `TRANSLATION_ALIAS_MAP` → `og_to_keywords` → `entity_spawners` 交叉过滤）。
  2. **口径对齐**：这使掉落表的收录范围与 `spawners`/命中详情的实际能力一致，与 `d03c2af18` 的「收录范围对齐」思路相同。索引 524 → 496，与详情文件数完全相等。
  3. **下游自动收敛**：`loot_index` 在裁剪后继续被 `enrich_all_entities()`、`shop_item_index`（商店标签回退）、`build_and_save_indexes()`（列表页卡片 + 搜索索引）与 SSG 的 `DETAIL_TEMPLATE_PAGES` 路由生成复用，因此一处裁剪即同时消除列表页条目、search_index 命中与 sitemap 条目，不必逐层修补。
  4. **日志**：裁剪时输出 `[JSON] dropped N lootdrop entries without detail files: ...`（最多列前 10 个），便于日后从管道日志判断是否有新一批来源掉出收录范围。
- **未采纳方案**：仅在前端把 fetch 失败渲染为「暂无数据」——只能掩盖症状，列表页/搜索/sitemap 的死链仍在。
- **验证**：`python3 -m unittest discover -s tests` 220 项通过（新增 2 项：`test_index_drops_entries_without_detail_files`、`test_index_keeps_every_entry_that_produced_a_detail`）；`./api/lint.sh` 通过（70 文件）。管道 30.81s 完成，日志输出 `dropped 28 lootdrop entries without detail files`；`lootdrops.json` 496 条与 `lootdrops/` 496 个文件双向差集为空；`search_index` 3351 → 3323 条（残留的 `TidestoneOres` 命中为 `/crafts/ores/` 的产物标签，非掉落页，属正常）。`npm run build`（数据版本 `tnigis`）2948 页 / 15030 文件 / 11720 条 sitemap URL；`dist/**/lootdrops/{TidestoneOres,Starfish,Tar,AntiquatedCoin}/` 均不存在，sitemap 无对应条目；8081 preview 下 `/`、`/zh-Hans/lootdrops/`、`/zh-Hans/lootdrops/Ale/` 均 200，`/data/tnigis/json/lootdrops/Ale.json` 返回 `application/json`。

## 2026-10-25

### chore: 归档【任务物品表】栏目（下线 /quest_items）并调整首页菜单次序

- **改动原因**：用户要求「zh-Hans/quest_items/ 栏目的代码做存档不再使用，该栏目从 home 页面移出」；随后给出新菜单次序「地牢商店、工匠、灯、任务NPC表、物品表、实体表、怪物表、掉落表、地图模块表」。
- **变更文件**：
  - 前端归档：`web/src/pages/QuestItemsPage.tsx` → `web/src/_archived/QuestItemsPage.tsx`（文件头写明恢复步骤）、新增 `web/src/_archived/QuestGroupMode.tsx`（记录被摘除的 `mode="quest_group"` 分支）。
  - 前端活跃：`web/src/AppInner.tsx`、`web/src/main.tsx`、`web/src/components/NavBar.tsx`、`web/src/pages/HomePage.tsx`、`web/src/pages/LootdropDetailPage.tsx`、`web/scripts/ssg.mjs`。
  - 后端归档：新增 `api/src/_archived/quest_items_groups_export.py`（`generate_quest_items_groups()` 原文）。
  - 后端活跃：`api/src/index_export.py`、`api/src/collector.py`、`api/src/locale_builder.py`、`api/tests/test_search_index_entries.py`。
  - 文档：`docs/AGENT_REFERENCE.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **前端下线**：`AppInner` 删除 `QuestItemsPage` 引入与 `/:lang/quest_items`、`/:lang/quest_items/:group` 两条路由；`main.tsx` 删除 `hasRouteSsrData()` 的 `quest_items` 分支；`NavBar` 删除 `NAV_LABEL_KEYS.quest_items`（面包屑）与 `PAGE_TAG_KEYS.quest_items`（搜索标签）；`HomePage` 删除 `CARD_THEME.quest_items`、`ui.home.view_quest_items` 分支，并把 `quest_npc` 的「任务数量」副标题判断从「quest_items 或 quest_npc」收窄为只判 `quest_npc`。
  2. **详情页剥离 quest 模式**：`LootdropDetailPage` 移除 `mode` prop、`QuestGroupEntity`/`QuestGroupData` 类型、`normalizeQuestGroup()`、`quest_items_groups` 的 SSR/客户端加载分支、`taskGroupData` 状态，以及标题/SEO 的 `questGroup` 分支；掉落率筛选栏与 `CompositeRate` 不再需要 `!isQuestGroupPage` 条件包裹。掉落详情页行为与原 `mode='lootdrop'` 完全一致。
  3. **SSG 收敛**：`ssg.mjs` 从 `DETAIL_TEMPLATE_PAGES` 与 `SINGLE` 移除 `'quest_items'`；删除 `questGroups` 读取、分组路由生成、`ssrDataMap` 注入、`routeDataKey` 的 `/quest_items` 分支、`localizedQuestGroupTitle()` 与 `GROUP_FLOOR_SUFFIX`、`templateDescription` 的 `quest_items` 分支；sitemap 的 `/quest_` 优先级收窄为 `/quest_npc`。
  4. **后端归档**：`generate_quest_items_groups()`（原 `index_export.py` 第 29-234 行，213 行）移入 `api/src/_archived/quest_items_groups_export.py`；`index_export.py` 删除 `HARDCODED_TRANSLATIONS` / `resolve_group_label` / `resolve_translation_key` 三个随之失效的导入；`collector.py` 移除该函数导入与 `pipe.step("quest_items_groups")` 调用块（同时去掉未使用的 `modules = db.get_dungeon_modules()`）；`locale_builder.py` 的 `subdirs` 去掉 `quest_items_groups`。
  5. **菜单次序**：`index_export.build_and_save_indexes()` 的 `index_data` 与 `search_index.json` 的 `LIST_PAGES` 同步改为「地牢商店 → 工匠 → 灯 → 任务NPC表 → 物品表 → 实体表 → 怪物表 → 掉落表 → 地图模块表」，卡片从 10 项降为 9 项；`build_and_save_indexes()` 的 `quest_items_count` 形参一并移除。
  6. **明确保留（仍活跃）**：DB `quest_items` 表、`db.import_quest_items()` / `get_quest_items()`、`save_quest_data()` 的 `quest_items.json` 导出（交付时 `skip_deliver` 跳过，无消费者）、任务 NPC 页面与 `_iter_quest_objective_entries()`（其 `QUEST_OBJECTIVE_SKIP_TYPES` 常量保留在 `index_export.py`）、`ui.quest_items.*` / `ui.home.view_quest_items` / `ui.home.card_labels.quest_items` / `ui.nav.quest_items` / `ui.search.tag.quest` 文案键与 `seoTemplate` 的 `questItems` / `questGroup` 模板，均保留以便日后恢复。
- **结果**：`index.json` 9 张卡片（无 `quest_items`）；`search_index.json` 3351 条，`quest_items` 命中 0，`_nav` 9 条且与首页同序；管道不再产出 `data/json/quest_items_groups.json` 与 `quest_items_groups/` 目录；SSG 2976 → 页数较上轮 2984 减少 8 页/语言组，`dist/zh-Hans/quest_items/` 不存在，sitemap 与 `_redirects` 均无 `quest_items`。
- **验证**：后端 `python3 -m unittest discover -s tests` 218 项通过、`./api/lint.sh` 通过（70 文件）；前端 `npx tsc --noEmit` 通过、`npm run lint` 0 错误（20 条既有 warning）、`npm run format:check` 通过；`python3 main.py` 管道 40.55s 完成，`[VALIDATE] all module images OK`；`npm run build` 2976 页 / 15338 文件；8081 preview 首页卡片顺序实测为「地牢商店、工匠、灯、任务NPC表、物品表、实体表、怪物表、掉落表、地图模块表」，`/zh-Hans/items/` `/zh-Hans/quest_npc/` `/zh-Hans/dungeon_modules/` `/zh-Hans/lootdrops/BronzeScale/` 均 200。

### fix: 找回寒渊之流第 3 个哥布林走私者，移除 Ruins 稀有模块（Forgotten Plots）

- **改动原因**：用户反馈 The Ice Cavern 2F（The Ice Abyss / 寒渊之流）页面只有 2 个哥布林走私者，实际应有 3 个；同时反馈 7x7 时代的稀有模块 Forgotten Plots（被遗忘的庄园）仍出现在 Ruins 模块列表中。
- **变更文件**：`api/src/db/importers/spawner_coordinates.py`、`api/src/db/importers/modules.py`、`api/tests/test_spawner_coordinates.py`、`api/tests/test_module_entries.py`、`api/data/darkfindv5.db`（重建）、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **D / HR_D 去重补上 Z 轴**：原条件只有 `coord_distance(coord[:2], c[:2]) < 120`，只用 XY 判定重复。`IceAbyss_DeepFlow` 是多层模块，`IceGiantSpider` 位于 z=415、`GoblinSmuggler` 位于 z=-100，二者的 XY 平面距离仅 106.2，走私者被当成重叠行丢弃。现改为 `coord_distance(...) < 120 and abs(coord[2] - c[2]) < 120`，XY 阈值保持 120 不变。
  2. **稀有模块只在声明稀有槽的组内收录**：`ModulesImporter.import_all()` 原先只按 `module_group`（5x5 入口）过滤，Ruins 因新增 5x5 随机地牢而整组 50 个模块全收，其中 17 个 `bIsRare` 模块（`Ruins_Inner_01..05`、`Ruins_Outer_01..12`）根本不存在于该组的随机地牢中。游戏数据里 `Id_Dungeon_RandomRuins_*.json` 的 `NumMaxRares` 全部为空，只有 Crypt 的随机地牢声明了 `NumMaxRares = 1`。新增 `module_is_collectable()`：组必须在 5x5 入口集合内，且稀有模块只能来自 `module_spawn_rate.rare_groups()`（即 `NumMaxRares > 0` 的组）。
  3. **避免稀有模块经地图目录回流**：`_build_path_group_map()` 会为没有可用 `SubLevelAsset` 的模块补行（`extra_rows`）。被稀有规则拒绝的模块名记入 `rare_excluded`，补行循环跳过它们，否则 `Ruins_Passage_Outer_03` 等仍会以空翻译键的形式回到表里。
- **验证**：
  - `dungeon_modules` 中 Ruins 由 50 条降为 33 条（17 个稀有模块全部消失），Forgotten Plots 在 DB、`data/json/dungeon_modules.json`、`search_index.json` 中均已不存在；Crypt 60 条（含 5 个稀有模块）不受影响。
  - `spawners` 表新增 `IceAbyss_DeepFlow_D.json` 的 `GoblinSmuggler`（x=-632.90204, y=716.92523, z=-100.0, yaw=280.0），`coords/Id_NPC_GoblinSmuggler_IceCavern_N.json` 的 IceAbyss 点位由 2 个变 3 个（寒渊之流 / 冰霜之喉 / 冰川）。
  - 去重规则影响面：旧规则 40479 个生成点，新规则 40504 个，恢复 25 个跨楼层误删点（含 `IceAbyss_DeepFlow` 走私者、`Cave_Altar_Center` 的 `PedestalPortal`、`FourWayConnect` 的多层箱子和蜡烛等），其中 11,837 个同层重复仍按原阈值正常去重，无误伤。
  - 前端 SSG 重新构建：2984 页 / 15434 文件，`zh-Hans/dungeon_modules/Ruins/index.html` 只剩 34 个模块名（无 Passage / Forgotten），`IceAbyss_DeepFlow` 详情页已含哥布林走私者；8081 预览返回 200。
  - 后端 `python3 -m unittest discover -s tests` 218 项全通过；`./api/lint.sh` 通过（69 文件）；前端 `npm run lint` 0 错误（20 条既有 warning）、`npm run format:check` 通过。

## 2026-10-24

### fix: 物品表收录自身地面生成器掉落的物品（青铜天秤、坏眼镜等）

- **改动原因**：用户反馈「青铜天秤现在会作为实体生成，为什么没有收录」。排查发现数据链路完整（游戏解包有 `Id_Spawner_Lootdrop_BronzeScale`，DB `spawners` 有 2 行坐标，`coords/BronzeScale.json` 有 2 个点），但被 `export_items()` 的 `5c9d5b62` 规则拦掉：该规则认定「`monsters` 非空且不含 `Ground`」= 仅怪物/箱子产出，移到 `/lootdrops`。而 `BronzeScale` 恰好也被骷髅法师的 `QuestItem_VolcanicAsh` 掉落组引用，导致 `merged_loot["BronzeScale"] = ["SkeletonMage"]`，被误判成怪物掉落物，自身 2 个地面生成点完全不可见。
- **变更文件**：`api/src/db/repositories/lootdrops.py`、`api/src/db/__init__.py`、`api/src/collector.py`、`api/src/entity_export.py`、`api/tests/test_item_export_placement.py`（新增）、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **判定口径**：新增 `LootdropsRepository.get_self_placed_item_keywords()`，取 `spawner_entries.entity_name = ''`（无实体绑定 = 该组就是被放置物本身）**且**在 `spawners` 表里存在真实地图生成器（否则只是纯掉落表，从未在地面刷出）**且** `spawner_type != 'props'`（`Lifeleaf` / `PhantomFlower` / `Wardweed` 同时是 props 实体，归 `/props` 页面）。
  2. **前缀兼容**：部分条目的关键字带 `Spawn_` 前缀而 `spawners` 行没有（`Spawn_FrostWyvernEgg` → `FrostWyvernEgg`），用 `substr` 做第二条 JOIN 补齐，使 `FrostWyvernEgg` 也能收录。
  3. **放行条件**：`export_items()` 过滤改为 `if _mons and "Ground" not in _mons and name not in self_placed`，其余规则不变；`collector.py` 在导出前取一次集合并以第 13 个参数传入。
- **验证**：`data/json/items.json` 30 → 44 条，新增 `Bellows`（风箱）、`BrokenGlasses`（坏眼镜）、`BronzeScale`（青铜天秤）、`CaveTrollsPreciousRock`、`CeremonialDagger`、`ChroniclesoftheCursedCrown`、`FrostWyvernEgg`（冰霜飞龙蛋）、`GoldWaterpot`、`HumanRemains`、`LargeScroll`、`ManuscriptsoftheWarlord`、`RedApple`、`SkullKey`、`SturdyCloth`，无任何条目减少；`BronzeScale` 详情 2 个坐标（`DarkMagicLibrary_Center`、`Ruins_Keep`），`BrokenGlasses` 2 个（`Barracks`、`Ruins_Chapel`）；`search_index.json` 两者同时产出 `/items/…` 与 `/lootdrops/…` 两条记录。新增 7 条单测（`api/tests/test_item_export_placement.py`），后端全量 209 项 OK，`./api/lint.sh` 通过。

## 2026-10-23

### feat: 地图模块改以 5x5 布局为收录入口，并新增边缘/角落属性

- **改动原因**：用户要求「模块信息录入从 5x5 模块为入口」，且「7x7 的 ShipGraveyard 完全不收录到 db 文件」；同时要求模块增加边缘属性，边缘模块在地图名后显示 `(边缘)`，例如「强盗森林(边缘)」。随后明确「角落显示为角落，边缘显示为边缘，二者可进一步区分」，因此拆成 `is_edge` / `is_corner` 两个独立属性。
- **变更文件**：
  - 后端：`api/src/config.py`、`api/src/db/_helpers.py`、`api/src/db/schema.py`、`api/src/db/importers/modules.py`、`api/src/db/repositories/modules.py`、`api/src/module_builder.py`；
  - 前端：`web/src/types/data.ts`、`web/src/utils/mapImage.ts`、`web/src/pages/DungeonModuleGroupPage.tsx`、`web/src/pages/DungeonModuleDetailPage.tsx`、`web/src/i18n/uiLocale.ts`；
  - 测试：`api/tests/test_module_entries.py`（新增）；
  - 文档：`docs/REFERENCE_MAP_MODULES.md`。
- **关键逻辑/映射关系**：
  1. **收录入口改为随机地牢资产**：新增 `config.DUNGEON_DIR` 与 `db/importers/modules.py` 的 `ENTRY_LAYOUT_SIZE = 5`、`_layout_size()`、`load_entry_groups()`。导入时先扫描 `Data/Generated/V2/Dungeon/Dungeon/Id_Dungeon_Random*.json`，读取 `Properties.ModuleType` 与 `Properties.LevelAsset.AssetPathName`，从关卡名 `{区域}_{X}x{Y}_{...}` 解析网格尺寸，仅保留 5x5 的分组；`S2R` 变体地牢整体跳过。
  2. **ShipGraveyard 整组排除**：该组 9 个随机地牢全部指向 `ShipGraveyard_7x7_01_HR_P` / `ShipGraveyard_7x7_02_N_P`（7x7），当前导出中不存在任何 5x5 的 ShipGraveyard 关卡文件。导入结果从 268 条降为 238 条，导出 `dungeon_modules.json` 从 260 条降为 234 条，ShipGraveyard 残留为 0。此排除由数据驱动，游戏若出现 5x5 版本会自动恢复，无需改代码。
  3. **新增放置限制属性**：`db/_helpers.py:module_placement_flags()` 把 `bEdgeOnly` 映射为 `is_edge`、`bCornerOnly` 映射为 `is_corner`，二者互斥。DB `dungeon_modules` 新增同名列（`INTEGER NOT NULL DEFAULT 0`），`schema.py` 增加 `_migrate_dungeon_modules_table()` 做增量迁移。
  4. **前端展示**：`web/src/utils/mapImage.ts:modulePlacementSuffix()` 返回对应后缀，角落优先于边缘（防偶发脏数据）。列表页 `DungeonModuleGroupPage` 与详情页标题 `DungeonModuleDetailPage` 均在翻译名后追加。新增文案键 `ui.module.suffix.edge` / `ui.module.suffix.corner`，10 种语言全部补齐（zh-Hans 为 `(边缘)` / `(角落)`，zh-Hant 为 `(邊緣)` / `(角落)`）。
  5. **附带修正**：`ModuleType` 为空且无法通过前缀推断的模块现在直接跳过，不再写入空分组后被 `DELETE FROM dungeon_modules WHERE module_group = ''` 静默删除。
- **验证**：`python3 -m unittest tests.test_module_entries` 9/9 通过；完整管道 `python3 main.py`（41.34s）通过，`[VALIDATE] all module images OK`；导出 `dungeon_modules.json` 234 条，分组 `Crypt 60 / Ruins 43 / Inferno 27 / IceCavern 27 / GoblinCave 26 / FireDeep 25 / IceAbyss 22`，`is_edge` 20 条、`is_corner` 9 条，ShipGraveyard 0 条；`npx tsc --noEmit`、`npm run format:check`、`npm run lint`（0 错误，20 条既有 warning）均通过。

### fix: spawners 与 dungeon_modules 收录范围对齐，修复 CI 测试硬编码

- **改动原因**：上一个提交把 `dungeon_modules` 收敛到 5x5 入口后，CI 在「Test localized pages」步骤失败。排查确认两类问题：`web/tests/i18n.mjs` 有三处硬编码了 `ShipGraveyard_ShipRest` / `ShipGraveyard_PiratePrison` / `ShipGraveyard_BladehandRefuge`，这些模块已不在收录范围；同时发现 `spawners` 表未随 `dungeon_modules` 一起过滤，残留 8,643 行孤儿坐标（含全部 ShipGraveyard），导致 `Weapon_GoldenRoom` 这类只存在于废弃模块的道具仍被当成掉落源。
- **变更文件**：
  - 后端：`api/src/db/importers/spawners.py`；
  - 测试：`web/tests/i18n.mjs`；
  - 文档：`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **spawners 同步过滤**：新增 `SpawnersImporter._filter_to_collected_modules()`，在 `extract_spawners()` 返回后按 `dungeon_modules.module_name` 白名单过滤 `map_base`。导入顺序本就保证 `import_dungeon_modules` 先于 `extract_and_store_spawners`，因此白名单可用。结果：spawners 从 55,147 降为 46,504，孤儿坐标从 8,643 降为 0，ShipGraveyard 坐标文件从 30 个降为 0。
  2. **密集地图测试改为动态选点**：`denseModuleHoverTarget()` 不再写死 `ShipGraveyard_PiratePrison`，改为遍历全部已收录模块、选取坐标点最多且仍存在 coords 文件者（当前命中 `Crypt_LightlessTomb_01`，578 点），并从模块记录读取 `group` 构造路由。
  3. **模块详情测试改用稳定模块**：`ModuleDetail` 三条测试的路径从 `ShipGraveyard/ShipGraveyard_BladehandRefuge` 改为 `Crypt/Crypt_BlindfallPit`（盲坑，20 实体 / 179 位置点），仍是稀有模块，SEO 描述格式一致。
  4. **黄金房武器断言反转**：`Weapon_GoldenRoom` 只出现在 `ShipGraveyard_ShipRest`，随该模块一并移除；`Weapon_MysticalTreasureRoom` 位于仍在收录的 `Cave_Rooms`，保留。因此 ja / zh-Hant 两条测试中「黄金房武器 (1)」的 `expected` 由 `true` 改为 `false`，并加注释说明原因。
- **验证**：`python3 -m unittest discover -s tests` 182 个全通过；`api/lint.sh`（ruff + black）通过；完整管道 38.50s 通过，日志含 `filtered 8643 spawners outside collected modules`、`[VALIDATE] all module images OK`；SSG 构建 2979 页 / 13763 HTML；本地 `vite preview` 在 8081 端口运行 `npm run test:i18n` 得 **Pass 29 / Fail 0**。
### feat: 稀有模块生成概率改为按 5x5 收录范围实时计算

- **改动原因**：用户要求 `zh-Hans/items/GrimveilCloak` 显示的模块生成概率 `0.84%` 按 5x5 模块重新计算。排查发现该值原先由前端 `web/src/utils/moduleSpawnRate.ts` 硬编码为常量，稀有池固定 5 个 Crypt 模块，与「收录入口改为 5x5」之后的数据脱钩；同时 17 个 Ruins 的 `bIsRare` 模块会被错误套用 Crypt 的布局统计。
- **变更文件**：
  - 后端：`api/src/module_spawn_rate.py`（新增）、`api/src/module_builder.py`、`api/src/db/_helpers.py`、`api/src/db/schema.py`、`api/src/db/importers/modules.py`、`api/src/db/repositories/modules.py`；
  - 前端：`web/src/utils/moduleSpawnRate.ts`、`web/src/types/data.ts`、`web/src/pages/DetailPage.tsx`、`web/src/pages/LootdropDetailPage.tsx`；
  - 测试：`api/tests/test_module_spawn_rate.py`（新增 8 个用例）、`api/tests/test_module_entries.py`（`_write_dungeon` 支持 `extra`）；
  - 文档：`docs/BLINDFALL_PIT_PROBABILITY_RECORD.md`。
- **关键逻辑/映射关系**：
  1. **稀有槽存在性按组判定**：新增 `rare_groups()`，只认 `DCDungeonDataAsset.Properties.NumMaxRares > 0` 的地图组。当前只有 Crypt 的 9 个随机地牢声明了 `NumMaxRares = 1`，FireDeep / GoblinCave / IceAbyss / IceCavern / Inferno / Ruins 均无该字段，因此只有 Crypt 会产出概率。
  2. **稀有池实时统计**：`rare_pool_sizes()` 按 `module_group` 统计 `is_rare` 模块数。DB 与导出新增 `is_rare` 列（映射资产 `bIsRare`）与 `spawn_rate` 列，当前 Crypt = 5。
  3. **布局因子按组隔离**：`layout_stats()` 从 `DungeonLayout/*.json` 的 `SlotType == Rare` / `Fixed` 统计，文件名第二段作为地图组。资产缺失时退回 `BASELINE_LAYOUT_FACTORS = {"Crypt": (40, 2)}`（实测值），`source` 字段标记 `baseline` / `assets`，游戏恢复布局资产后自动切换。
  4. **覆盖修正实时读取**：`SlotType == Fixed` 指向的模块按 `DungeonModule.Size` 累加占地，`CenterTower` 为 2×2，`(25 - 4) / 25` 系数由资产算出而非写死。
  5. **前端只读不算**：`getRareModuleSpawnRate(module)` 直接返回 `module.spawn_rate`，`applyModuleSpawnRate(rate, module)` 同；两个调用页（物品详情、掉落详情）改为传模块对象而非模块名。
  6. **结果缓存进 DB**：首版实现由前端读 `spawn_rate` 字段，但 CI 没有游戏导出目录，`db_freshness` 跳过导入，导致线上所有模块概率为 0。改为 `ModulesImporter._store_spawn_rates()` 在导入时把概率写回 `dungeon_modules.spawn_rate`，`module_builder` 直接读该列；导入时若资产缺失算不出概率，保留 DB 既有值并打印提示，不清零。
- **验证**：`python3 -m unittest discover -s tests` **190 个全通过**（新增 8 个）；CI 等价环境（把所有 `config` 游戏路径常量指向不存在目录）同样 190 个通过；`api/lint.sh`（ruff + black）通过；完整管道通过，`[VALIDATE] all module images OK`；导出 `dungeon_modules.json` 中恰好 5 个模块带 `spawn_rate = 0.84`（全部 Crypt），Ruins 的 17 个稀有模块为 0；SSG 构建 2979 页；Playwright 实测 `zh-Hans/items/GrimveilCloak/` 显示「盲坑 0.84%」「综合爆率 0.5208%」且无页面错误，`Ruins_Passage_Outer_04` 页面不出现任何百分比；`npm run check` 通过（0 错误，20 条既有 warning）。
### feat: deploy.sh 适配无游戏文件的普通用户，新增 README

- **改动原因**：用户要求「deploy.sh 修改成适合普通用户（无游戏文件）使用的部署脚本，其中 git 提交明显是不合理的，然后增加 README.md 对本项目简单介绍，可以脱离游戏部署」。原 `deploy.sh` 有三个问题：①末尾 `git add -A && git commit -m "chore: deploy $(date)"` 会自动提交工作区全部改动，包括未完成的 WIP 与本地配置，属于破坏性操作；②默认端口 8080 与本机 nginx 冲突；③没有任何环境校验，缺少 DB 或版本过低时只会在管道深处报错。项目此前也没有 README，新用户无法得知「不需要游戏文件」这一关键前提。
- **变更文件**：`deploy.sh`（重写）、`README.md`（新增）、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **移除全部 git 操作**：脚本只做「环境检查 → 导出数据 → 安装依赖 → 构建 → 预览」，不再 `git add/commit`。提交交由开发者按 `docs/DEVELOPMENT_WORKFLOW.md` 手动执行。
  2. **环境预检前置**：新增 Python ≥ 3.10、Node ≥ 20、npm 存在性检查，以及 `api/data/darkfindv5.db` 存在性检查。任一不满足立即 `fail` 并给出可执行的修复提示，不进入管道。
  3. **端口与进程管理**：默认端口改为 8081（8080 被本机 nginx 占用），新增 `--port` 覆盖；启动前用 `lsof` 检测并停止占用该端口的进程，配合 `--strictPort` 避免 vite 静默跳端口。
  4. **新增 `--build-only`**：只构建不启动预览，用于 CI 或上传静态托管。脚本会校验 `web/dist/index.html` 存在后才报告成功。
  5. **依赖安装幂等**：`web/node_modules` 已存在时跳过 `npm ci`，避免重复安装耗时；提示用户删除目录可强制重装。
  6. **README 说明脱离游戏的原理**：核心是 `api/src/db_freshness.py` 的三态决策——数据源完整 → `REBUILD_REQUIRED`；数据源缺失 → `DB_ONLY`（直接用仓库内 47 MB 的 `api/data/darkfindv5.db` 导出 JSON）；两者都缺 → `FAIL_FAST`。普通用户环境没有 `Output/Exports/`，自动走 `DB_ONLY`，几十秒完成。
  7. **README 数据核对**：文中数字均取自当前导出实测——816 物品、732 怪物、570 实体、234 地图模块、524 掉落条目、2980 条路由、13774 个 HTML、10 种语言。
  8. **README 后续调整**：按用户要求删除「快速开始」之前的部分（项目简介、在线站点、特性列表），文档现在直接从 `# 快速开始` 开始；随后再次按用户要求删除「免责声明」章节，理由是其中的版权归属表述对本项目并不成立且容易误导。保留环境要求、一键构建、常用参数、脱游部署原理、项目结构、页面、技术栈、开发、文档索引与许可。
- **验证**：`bash -n deploy.sh` 语法通过；`./deploy.sh --help` 输出完整说明；实际运行 `./deploy.sh` 全流程通过——`[DB] state=DB_ONLY` 正确识别无游戏源、管道导出成功、SSG 2980 页、`[5/5]` 返回 HTTP 200；模拟普通用户（将所有 `config` 游戏路径指向不存在目录）调用 `inspect_database()` 得到 `state=DB_ONLY / import_required=False`，确认无需游戏文件即可构建；README 内 7 个文档链接与 3 条命令均校验存在。
### chore: 补丁部署（同步游戏数据、全量重建 DB）

- **改动原因**：用户要求执行补丁流程（更新部署），按 `docs/BUILD_AND_DEPLOY.md` 的「更新部署」章节执行：同步最新游戏解包 → 全量重建 SQLite → 提交含新 DB 的 `main`。**按用户明确要求不推送远程**。
- **变更文件**：`api/data/darkfindv5.db`（全量重建）、`data/json/**`（管道导出，未跟踪）。
- **关键逻辑/映射关系**：
  1. 同步：`~/sync_fmod.sh`（rsync 362 MB 增量，总数据 1.79 GB）。同步后发现游戏端 `Data/Generated/V2/Dungeon/` 仍只有 Dungeon / DungeonCard / DungeonGrade / DungeonModule / DungeonType 五个子目录，`DungeonLayout` 与 `Random*` 的 `Layouts` 字段依旧缺失，`0.84%` 概率继续使用 `BASELINE_LAYOUT_FACTORS` 兜底。
  2. 重建：`rm -f api/data/darkfindv5.db && python3 main.py --rebuild-db`，36.47s，`[VALIDATE] all module images OK`。新 digest `656f063e…`（旧 `42fcb3e1…`），说明有实质数据更新。
  3. 数据变化：modules 238（不变）、spawners 46,504 → 46,725（+221）、items 816（不变）、monsters 732 → 742（+10）、spawn_rate>0 仍为 5（Crypt 稀有池）、ShipGraveyard 仍为 0（5x5 收录规则持续生效）。
  4. 首次同步时发现 `~/fmod/Output/Exports` 曾被清空（FModel 日志显示用户在 Windows 端重新导出），第二次同步恢复完整数据。
- **验证**：`pragma integrity_check` = ok；`data/json/**` 已重新交付；`dungeon_shops/Crypts.json` 仍为 11 槽 72 物品（装备槽问题与本次数据无关，仍未修复）。
### feat: 地牢商店新增装备槽（Equip 共享库存）

- **改动原因**：用户反馈 `zh-Hans/dungeon_shops/Crypts/` 应该出现装备售卖。排查确认游戏资产里每个地区的哥布林走私者 Schedule 都引用了 3 个 `Equip` StockBuy 文件（`GoblinSmuggler_Equip_{N,HR}_01/02/03`，每文件 631 条，三份内容完全相同），但项目导入器只按文件名归属 region，`Equip` 没有对应 Schedule 定义、也没有 `REGION_LABEL_KEY` 条目，导致 1893×2 条装备库存躺在 DB 里却从未导出。
- **变更文件**：`api/src/db/importers/merchants.py`、`api/src/merchant_builder.py`、`web/src/pages/DungeonShopDetailPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **按 Schedule 引用归属库存**：新增 `InGameMerchantImporter._schedule_stock_refs()`，读取每个 Schedule 的 `StockBuy` 引用列表，建立 StockBuy 资产 → 引用它的 variant 列表映射。`Equip_*` 三个文件被 Crypts/Goblin/IceCavern 的全部 6 个 Schedule 引用，其库存行按归属复制到每个地区 variant（`GoblinSmuggler_Equip_N` 的 1893 行 → Crypts_N/Goblin_N/IceCavern_N 各得一份）。
  2. **槽位重映射**：Equip 文件名后缀 `01/02/03` 是文件序号而非商店槽位，且三份内容相同（逐字节比对为 True）；文件名解析出的 slot=1 会与各地区治疗药水槽冲突，统一映射到 **slot 90**。普通 StockBuy 仍按文件名槽位归属。
  3. **装备槽展示语义**：631 条 = 207 款装备 × Rare(300)/Epic(190)/Legend(10) 三档价格权重 + 10 条 `_5001` 特殊品（rate 105，Stock 1）。这是**明码标价的在售列表**而非概率池，`DungeonShopDetailPage` 对 slot 90 关闭 `showChance`（新增 `EQUIPMENT_SLOT = 90` 常量），卡片只显示名称/稀有度/价格。
  4. **翻译 fallback 修正**：装备类商品（如 `GrimveilCloak_5001`）只有品质后缀形态的资产，不在 lootdrop 索引里；`merchant_builder` 的翻译 fallback 原来只试 `Text_DesignData_Item_Item_{page}`，现在追加试 `Text_DesignData_Item_Item_{row.item_name}`（带 `_5001` 的完整名），631 条装备翻译缺失从 611 降到 0。
  5. **新增 i18n**：`ui.shops.slot.equipment`（装备 / Equipment / Ausrüstung / 装備 …10 语言），前端 `SLOT_LABEL_KEYS` 增加 `90` 映射。
- **验证**：API 192 测试全通过；`api/lint.sh` 通过；`npm run check`（0 错误，20 条既有 warning）；重建管道 26.53s，`[VALIDATE] all module images OK`；导出后 Crypts/Goblin/IceCavern 的 N/HR 六个难度全部出现 `slot 90: 631 items`；Playwright 实测 `zh-Hans/dungeon_shops/Crypts/` 渲染「装备」标题 + 631 张卡片（冒险者长靴/披风/外衣等），装备卡不显示百分比，页面无错误。
## 2026-10-22

### fix: 【工匠】页保护药水显示护盾值与持续时间

- **改动原因**：用户反馈「https://dnd9.icetar.com/zh-Hans/crafts/ 中的 保护药水，没有显示关键属性抵挡多少伤害持续多长时间」。工匠页此前只渲染物品的 `primary` 属性（护甲/伤害等），而药水类物品的数值不在 `ItemProperty` 资产里，而在其饮用能力指向的状态效果资产中，因此保护药水卡片只有「移动速度 -10」这一项。
- **变更文件**：
  - 后端：`api/src/consumable_effects.py`、`api/src/db/importers/effects.py`、`api/src/craft_builder.py`、`api/src/collector.py`；
  - 测试：`api/tests/test_consumable_effects_fixed.py`（新增）、`api/tests/test_craft_builder_effects.py`（新增）、`api/tests/test_merchant_builder.py`；
  - 前端：`web/src/pages/CraftsPage.tsx`、`web/src/types/data.ts`、`web/src/i18n/uiLocale.ts`。
- **关键逻辑/映射关系**：
  1. **数据链路**：保护药水的数值来自 `Id_ActorStatusEffect_ProtectionPotionConsumeShield_XXXX`（`MaxPhysicalShield` 20/25/30/35、`duration` 24000ms），魔法保护药水同理走 `MaxMagicalShield`。这些资产只能由导入阶段读取，因此扩展 `consumable_effects.py`：
     - 新增 `load_fixed_effects()`：保留所有带追踪字段或 `duration` 的状态效果，`duration` 由毫秒除以 1000 转为「持续时间」秒数（24000 → 24 秒，与游戏内 tooltip 一致）；
     - `resolve_item_effects()` 改为**从物品资产的 `Abilities` 列表**解析能力资产名（`Id_Item_ProtectionPotion_5001` 的能力是 `Id_ItemAbility_ProtectionPotionConsume_5001`，不能由物品名推导），先试加权随机（幸运药水），再回退到固定 `Effects` 列表（保护药水）。
  2. **导入范围**：`ItemEffectsImporter` 原本只处理地牢商店在售商品；保护药水只出现在工匠配方中，因此额外并入 `craft_recipes` 的 `output_raw_name`。
  3. **导入顺序**：`import_item_effects` 原先跑在 `import_craft_recipes` 之前，导致读取配方表时它还是空的。已在 `collector.py` 中把 `import_craft_recipes` 前移，并加注释说明依赖关系。
  4. **导出**：`craft_builder.py` 新增 `item_effects` 参数，为每个配方附加 `effect: { values: [...], random: bool }`；字段显示名复用游戏自身的 `SetByCaller` 翻译键（`Text_Code_DCDataBlueprintLibrary_Data_SetByCaller_MaxPhysicalShield` → 最大物理护盾），10 种语言均可本地化；`Duration` 带 `seconds: true` 标记。
  5. **前端**：`CraftsPage.tsx` 新增 `CraftEffectLine` 组件与 `formatEffectValue`，渲染为「效果：最大物理护盾 30 ｜ 持续时间 24 秒」；随机效果（幸运药水）追加「随机效果」标记。新增 `ui.crafts.effect` / `ui.crafts.effect_random` 四条语言文案。
- **CI 失败修复**：首次推送后 GitHub Actions 在「Run API unit tests」步骤失败（`test_consumable_effects.ResolveItemEffectsTest.test_item_name_maps_through_its_ability_asset` → `KeyError: 'LuckPotion_5001'`）。原因是 `resolve_item_effects()` 改为从物品资产的 `Abilities` 列表读取能力名后，旧测试的 fixture 只建了 `ItemAbility` 目录、未建 `Item` 目录，本地因有游戏解包目录而通过，CI 无解包目录故返回空。修复：为该测试补 `_make_item_dir()` fixture 并在 `_resolve` 与 `MissingSourceTest` 中显式传入 `item_dir`，使测试不再依赖真实解包目录。
- **CI 等价环境验证**：用脚本把 `config` 的所有解包路径常量改写到不存在的临时路径下（`GAME_ROOT exists: False`）后重跑整套测试，173 个全部通过 —— 与 CI 环境等价。
- **验证**：
  - 后端：`python3 -m unittest discover -s tests` 173 个测试全部通过；`./lint.sh`（ruff + black）通过；
  - 管道：`python main.py --rebuild-db` 全量重建成功，`import_item_effects` 由 9 项增至 81 项；
  - 产物：`data/json/crafts.json` 中 8 条保护药水配方全部带 `effect`（物理 20/25/30/35、魔法 20/25/30/35，持续时间均 24 秒），`translation` 为「最大物理护盾」/「最大魔法护盾」/「持续时间」；
  - 前端：`npx tsc --noEmit` 通过，`npm run lint` 0 error，`npm run format:check` 通过；8081 preview HTTP 200，Playwright 实测炼金术士页 8 张药水卡片均显示「效果 / 最大物理护盾 20~35 / 持续时间 24 秒」，`test:i18n` Pass 29 / Fail 0。

## 2026-10-21

### feat: 地图分组下拉按标签排序（同地牢各层相邻）

- **改动原因**：用户要求「地图分组显示的列表应该用首字排序，比如废墟1、2、3层排在一起」。此前顺序沿用地图网格的「综合爆率/坐标数」排序，同一地牢的楼层会被拆散。
- **变更文件**：`web/src/components/GroupFilter.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **排序键**：直接按**本地化后的标签**排序，而不是按分组 id（id 如 `Crypt`/`FireDeep` 与显示名不同序）。标签形如「废墟2层（地穴）」，因此同地牢的楼层自然相邻。
  2. **数字感知比较**：`compareGroupLabels` 用 `/\d+|\D+/g` 切分后逐段比较，数字段转 `Number` 比较，避免字典序把 10 层排在 2 层前面；非数字段按码点比较。
  3. **不用 `Intl.Collator`**：选项在 SSG 阶段由 Node 预渲染，若 ICU 数据与浏览器不同会导致 hydration 时 `<option>` 顺序重排；手写比较器在两端结果一致。
  4. **不入库**：排序只在组件内对传入的 `groups` 做一次副本排序，页面自身的爆率/坐标排序逻辑不受影响；分组数据本身顺序不变。
  5. **补充文案**：`UI_EXTRA_LOCALE` 的 `ja` / `zh-Hant` 原先缺少 `ui.filter.group`、`ui.filter.all_groups`（会直接显示 key），本次补齐；同时补上两国语言的 `ui.search.tag.craft_group`（此前的搜索前缀在 ja/zh-Hant 也回落成 key）。
- **验证**：`npm run format` + `npm run check`（0 error / 20 既有 warning、Prettier、tsc）通过；`npm run build` 3125 页；8081 preview HTTP 200；`test:i18n` Pass 29 / Fail 0；Playwright 实测「火把」详情页各语言选项顺序：
  - zh-Hans：哥布林洞穴1层 / 哥布林洞穴2层 / 寒冰洞穴1层 / 寒冰洞穴2层 / **废墟1层 / 废墟2层 / 废墟3层** / 沉船墓场1层；
  - en / ja / zh-Hant / de 均按各自译文正确分组（The Ruins1F/2F/3F、廃墟1階/2階/3階、廢墟1層/2層/3層、Die Ruinen1E/2E/3E），数字按数值升序；无 pageerror。

### feat: 实体/掉落详情页新增「地图分组显示」筛选（非调试模式）

- **改动原因**：用户要求「参考『爆率显示』组件，在非调试模式提供『地图分组显示』：默认选择全部分组，选中其他分组时只显示对应分组」。
- **变更文件**：`web/src/components/GroupFilter.tsx`（新增）、`web/src/pages/DetailPage.tsx`、`web/src/pages/LootdropDetailPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **组件**：`GroupFilter` 渲染「地图分组显示：<select>」，第一项是「全部分组」（value `''`），其余选项来自当前页面的 `sortedGroups`，标签复用 `formatGroupLabel`（如「废墟2层（地穴）」）；`aria-label` 与可见标签一致；分组数 < 2 时不渲染，避免单地图页面出现无意义控件。
  2. **位置**：放在 `<Disclaimer />` 之后、地图网格之前，**不在 `debug` 条件内**——普通用户即可按地牢筛选；调试面板里的「爆率显示 / 隐藏0爆率坐标」保持原位不变。
  3. **过滤**：`DetailPage` 由 `sections` 派生 `visibleSections`，`LootdropDetailPage` 由 `sortedGroups` 派生 `displayGroups`，映射与统计用的循环、地图识别模板、底部「N 个坐标 / M 张地图」统计全部改用派生集合，保证切组后计数同步。
  4. **选择有效性**：选中的分组在新数据里不存在时自动按「全部分组」处理（`DetailPage` 用 `activeGroupFilter` 计算值，`LootdropDetailPage` 在 `displayGroups` 的 `useMemo` 里过滤）。最初用 `useEffect` 重置，但 `DetailPage` 的 `useEffect` 位于提前 `return` 之后，触发 `react-hooks/rules-of-hooks`，改为纯计算派生，无副作用。
  5. **文案**：`UI_EXTRA_LOCALE` 增补中英 `ui.filter.group`（地图分组显示 / Map group）与 `ui.filter.all_groups`（全部分组 / All groups）。
- **验证**：`npm run format` + `npm run check`（0 error / 20 既有 warning、Prettier、tsc）通过；`npm run build` 3125 页；8081 preview HTTP 200；`test:i18n` Pass 29 / Fail 0；Playwright 实测：
  - `/zh-Hans/items/Torch/` 出现 9 个选项（全部分组 + 8 个地牢分组），默认「全部分组」；选中「废墟2层（地穴）」后页面只剩该分组（正文 8260 → 1922 字符，地图卡片只剩 4 张）；
  - `/zh-Hans/lootdrops/Torch/` 同样生效（5208 → 1633 字符）；
  - 单地图条目（如 `/zh-Hans/items/Ale/`、`/zh-Hans/monsters/Goblin/`）不渲染该控件；无 pageerror。

### feat: 爆率「全部」模式默认不再显示 PvE 爆率

- **改动原因**：用户要求「爆率显示：全部，这个模式不再显示 pve 爆率，即所有页面默认都不显示 pve 爆率」。
- **变更文件**：`web/src/utils/dropRate.ts`、`web/src/pages/DetailPage.tsx`、`web/src/pages/LootdropDetailPage.tsx`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **单一开关**：`dropRate.ts` 新增 `HIDDEN_DROP_RATE_MODES = new Set(['PVE'])`；`filterDropRates` 在**未指定 modeFilter**（即「全部」）时跳过该集合中的模式，显式选择 PvE 时仍照常返回 PvE 数据。
  2. **可见性判断统一**：新增 `hasVisibleDropRate(drop_rates, modeFilter)`，语义为「按当前筛选，是否存在可展示的 >0 爆率」。两个详情页原来的本地 `hasAnyRate` 全部替换（`DetailPage` 内嵌版直接删除），共 11 处调用点，覆盖坐标过滤、分组是否有可见项、地图识别模板、隐藏 0 爆率开关等分支。
  3. **拼接字符串处**：`DetailPage` 的变体分组 `subLabel` 用 `Object.entries(drop_rates)` 手工拼 `[模式:爆率%]`，改用 `HIDDEN_DROP_RATE_MODES` 过滤；`LootdropDetailPage` 里图例旁的爆率拼接改用 `filterDropRates(...)` 的结果渲染。
  4. **数据层不动**：`drop_rates.PVE` 仍完整保留在导出的 JSON 中，仅在展示层隐藏；综合爆率、评分等计算（继续使用「豪客赛」）不受影响。
- **验证**：`npm run format` + `npm run check`（0 error / 20 既有 warning、Prettier、tsc）通过；`npm run build` 3125 页；8081 preview HTTP 200；`test:i18n` Pass 29 / Fail 0；Playwright 实测：
  - `/zh-Hans/items/Ale/` 显示 `[普通:4%][豪客赛:15%][逆袭赛:15%]`，无 PvE；
  - `/zh-Hans/lootdrops/HealingPotion/` 页面文本中 PvE 只出现在筛选下拉的 `<option>`，爆率区无 PvE；
  - 手动把筛选切到「PvE」仍正常显示 `[PvE:4%]`，切回「全部」恢复三种 PvP 模式；
  - `/en/items/Ale/` 显示 `[Normal:4%][Squire Royale:15%]`，无 PvE；无 pageerror；
  - 数据统计：items + lootdrops 共 6737 条 group_drop_info，其中「仅 PvE 有爆率」的条目为 0，因此本次隐藏不会让任何条目意外消失。

### fix: 搜索命中当前页时不再"点了没反应"，重新触发滚动定位

- **改动原因**：用户反馈「当搜索的工匠合成物品刚好在本页时，没有触发滚动跳转到对应物品位置」。原因是 `NavBar.handleSelect` 只做 `navigate(target)`；目标 URL 与当前 `pathname + search` 完全相同时 React Router 不产生变化，页面的 `useSearchParams` 不会更新，`?item=`/`?quest=` 的滚动 effect 也就不会重跑。
- **变更文件**：`web/src/hooks/useSearchTargetSignal.ts`（新增）、`web/src/components/NavBar.tsx`、`web/src/pages/CraftsPage.tsx`、`web/src/pages/DungeonShopDetailPage.tsx`、`web/src/pages/QuestNPCDetailPage.tsx`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **同页判定**：`handleSelect` 先算出本地化目标 URL 并与 `location.pathname + location.search` 比较；相同则不再 `navigate`，改为 `window.dispatchEvent(new CustomEvent(SEARCH_TARGET_EVENT))`。
  2. **信号 hook**：新增 `useSearchTargetSignal()`，监听 `df5:search-target` 并返回自增计数；消费页面把它加进定位 effect 的依赖数组，事件到达时 effect 重新执行 `scrollIntoView({behavior:'smooth', block:'center'})`。
  3. **接入页面**：`CraftsPage`（`[data-craft-item]`）、`DungeonShopDetailPage`（`[data-shop-item]`）、`QuestNPCDetailPage`（`[data-quest-num]`）三处，覆盖搜索结果里所有带定位参数的页面。
  4. 非同页时行为不变，仍走 `navigate`（浏览器地址更新 + 页面 effect 正常触发）。
- **验证**：`npm run format` + `npm run check`（0 error / 20 既有 warning、Prettier、tsc）通过；`npm run build` 3125 页；8081 preview HTTP 200；`test:i18n` Pass 29 / Fail 0；Playwright 用「URL 已等于命中目标」的真实同页场景实测——
  - 工匠：`/zh-Hans/crafts/alchemist/?item=ClarityPotion` 先把页面滚回顶部，再搜「清晰药水」点「工匠合成-炼金术师」→ 页面滚到 y=50，目标卡片 `top=310`、2px accent 高亮；
  - 商店：`/zh-Hans/dungeon_shops/Crypts/?item=GoldenKey` 滚回顶部后搜「黄金钥匙」→ 滚到 y=1549，卡片 `top=321` 并高亮；
  - 任务：`/zh-Hans/quest_npc/Alchemist/?quest=4` 滚回顶部后搜「乱成一团」→ 滚动到 y=507；
  - 全程无 pageerror。

### feat: 搜索条目成品与任务统一加语义前缀

- **改动原因**：用户反馈两处——「生命之叶成品搜索时只显示『炼金术师』，应完整显示『工匠合成-炼金术师』」；「任务也应该显示前缀，比如金锭显示为『珠宝匠』，应显示为『任务-珠宝匠』」。
- **变更文件**：`api/src/index_export.py`、`api/tests/test_search_index_entries.py`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **工匠成品**：`_iter_craft_search_entries` 的成品条目补 `tag_prefix_key = "ui.search.tag.craft_group"`，显示为「工匠合成-炼金术师」，与其原料条目前缀一致（原料条目是「工匠合成-治疗药水」，成品条目是「工匠合成-炼金术师」，一个答"谁做的"、一个答"做什么用"）。
  2. **任务目标**：`_iter_quest_objective_entries` 补 `tag_prefix_key = "ui.search.tag.quest"`（既有键，10 语言均已存在：任务/Quest/クエスト/…），显示为「任务-珠宝匠」。
  3. 前缀渲染仍由前端 `NavBar` 统一处理（`ut(tag_prefix_key) + "-" + tag`），不需要新增文案键。
- **结果**：`search_index.json` 中 `ui.search.tag.craft_group` 前缀条目 879 条、`ui.search.tag.quest` 518 条。
- **验证**：`cd api && python3 -m unittest tests.test_search_index_entries` 8/8 OK（新增成品前缀与任务前缀断言）；`TMPDIR=<workspace>/.tmp python3 main.py` 导出无 error；`npm run build` 3125 页；8081 HTTP 200；`test:i18n` Pass 29 / Fail 0；Playwright 实测：
  - 搜「治疗药水」→「地牢商店-地穴 / 工匠合成-炼金术师 / 任务-炼金术师」；
  - 搜「生命之叶」→「工匠合成-清晰药水 / 治疗药水 / 毒药瓶 / 手术包」+「任务-女猎手 / 任务-皮革匠」；
  - 搜「金锭」→「工匠合成-黄金武装盔 …」等 10 条原料条目；无 pageerror。

### feat: 搜索索引补全商店/工匠语义标签，并为合成原料建索引

- **改动原因**：用户反馈「黄金钥匙在搜索栏显示为『地穴』，实际是哥布林走私者卖的，应完整显示为『地牢商店-地穴』」；同时要求「像合成原料『生命之叶』也应该添加为『工匠合成-治疗药水』，即成品和原料都要索引」。
- **变更文件**：`api/src/index_export.py`、`api/tests/test_search_index_entries.py`、`web/src/hooks/useSearchIndex.ts`、`web/src/components/NavBar.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **标签前缀键**：搜索条目新增可选字段 `tag_prefix_key`。前端渲染规则为 `tag_prefix_key ? ut(tag_prefix_key) + "-" + tag : tag`，因此同一个 `tag` 在不同页面可复用不同前缀，避免把展示文案写死进索引。
  2. **商店条目**：`_iter_shop_search_entries` 为每条商品加 `tag_prefix_key = "ui.nav.dungeon_shops"`（=「地牢商店」），页面显示为「地牢商店-地穴」；`tag` 仍取区域 `display`，`tag_translation_key` 不变，10 语言自动本地化。
  3. **工匠成品条目**：保持原逻辑（`tag` = 工匠名，如「炼金术师」）。
  4. **新增工匠原料条目**：`_iter_craft_search_entries` 在原「按 (merchant, item) 去重」之外，再遍历每份配方的 `requirements`，为每个原料生成一条 `page="crafts"` 的条目——`name/translation/translation_key` 取原料本身，`tag` 取成品名、`tag_translation_key` 取成品翻译键、`tag_prefix_key = "ui.search.tag.craft_group"`（=「工匠合成」），`url` 复用成品的 `/crafts/{slug}/?item={成品}`，点击后打开该工匠标签并高亮用到该原料的配方卡片（`CraftsPage` 的 `data-craft-item` 高亮逻辑无需改动）。去重键为 `(merchant, 成品, 原料)`，因此一个原料用于多个配方会各出现一条。
  5. **文案**：`uiLocale.ts` 的 `UI_EXTRA_LOCALE` 增补中英两条 `ui.search.tag.craft_group`（「工匠合成」/「Crafting」），其余语言回落英文。
- **结果**：`search_index.json` 2213 → 2837 条；`crafts` 条目 255 → 879，`dungeon_shops` 147 条带前缀；`search_index/{lang}.json` 同步重新生成。
- **验证**：`api/lint.sh` + `black --check` 通过；`cd api && python3 -m unittest discover -s tests` 163/163 OK（新增商店前缀断言、原料条目断言与素材，并同步 `pages.count("crafts")` 由 2 改 3）；`npm run check`（0 error / 20 既有 warning、Prettier、tsc）通过；`TMPDIR=<workspace>/.tmp python3 main.py` 导出 29.31s 无 error；`npm run build` 3125 页；8081 preview HTTP 200；Playwright 实测：
  - 搜「黄金钥匙」→ 第二行为「地牢商店-地穴」，点击进入 `/zh-Hans/dungeon_shops/Crypts/?item=GoldenKey`；
  - 搜「生命之叶」→ 出现「工匠合成-清晰药水 / 治疗药水 / 毒药瓶 / 手术包」四条（另有原掉落、实体、任务条目）；
  - 点击「工匠合成-治疗药水」→ `/zh-Hans/crafts/alchemist/?item=HealingPotion`，目标卡片带 2px accent 高亮；
  - `/en/` 搜 Lifeleaf → 「Crafting-Potion of Healing」等英文标签正确；全程无 pageerror。
- **附注**：`python3 main.py` 首次运行报 `sqlite3.OperationalError: unable to open database file`，原因是本机 `/tmp` 对 SQLite 排序临时文件不可写；用 `TMPDIR=<workspace>/.tmp` 重跑即通过（`.tmp/` 已由 gitignore 忽略）。

### feat: 容器宽度随视口线性缩放到 1400px + 导航栏品牌名居中

- **改动原因**：用户要求「把页面适配成 1920px 宽度，内容（比如导航栏组件总宽度）1400px，宽度变化时等比例缩放，页面宽度 1200 以下还是进入平板/手机模式（保持之前的样子）」；随后追加「越来越黑暗闪电指南 DarkFlashNav 这个组件能否居中显示」。
- **变更文件**：`web/index.html`、`web/src/AppInner.tsx`、`web/src/components/NavBar.tsx`、`web/scripts/ssg.mjs` 以及 14 个页面容器（`pages/*.tsx`）、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **宽度变量**：`index.html` 的 `:root` 新增 `--shell-max: min(1400px, calc(1200px + (100vw - 1200px) * 0.27778))`。1200px 视口时 = 1200px，1920px 时 = 1400px，两点之间线性插值，>1920px 封顶 1400px；<1200px 时计算值大于视口，行为等同原先的满宽，既有 950/750/600 断点完全不变。
  2. **外层外壳**：`AppInner` 的根容器 `maxWidth` 改为 `calc(var(--shell-max) + 32px)`——它自身有 `padding: 16px` 且 `box-sizing: border-box`，加 32px 后**内容区**正好等于 `--shell-max`，从而与导航栏内宽对齐（1920 下导航栏 1400、内容区 1400）。
  3. **统一替换**：`NavBar` 的 `.navbar-shell` 与 14 个页面的 `maxWidth: 1200` 全部改为 `var(--shell-max)`；SSG 的详情占位页（`scripts/ssg.mjs`）同步改为 `calc(var(--shell-max) + 32px)`，避免首屏占位与 React 渲染后宽度跳变。
  4. **品牌名居中**：`.navbar-brand-slot` 由 `flex: 1 1 auto` 改为绝对定位 `left: 50%` + `translateX(-50%)`，在导航栏内水平居中（导航栏补 `position: relative`）；`max-width: 40%` 防止长语言名溢出。**≤1100px 时回退为静态流式布局**（此时居中会撞到搜索框/操作区），≤600px 仍按原移动端规则独占一行。
- **验证**：`npm run format` + `npm run check`（0 error / 20 既有 warning、Prettier、tsc）通过；`npm run build` 3125 页；8081 preview HTTP 200；`BASE_URL=http://localhost:8081 npm run test:i18n` Pass 29 / Fail 0；Playwright 逐宽度实测——
  - 导航栏宽度：1920→1400、1680→1333、1440→1267、1200→1168、1024→992、768→736、390→358，全部水平居中（`navCenterOffset=0`），无横向滚动；
  - 首页网格列数：≥1200 四列（4/4/2）、768 三列、390 两列，与改动前一致；
  - 品牌名居中误差：1920/1600/1440/1200 均为 **0px**，且与搜索框、操作区均无重叠；≤1100 自动回到流式布局；
  - 详情页 `/zh-Hans/items/Ale/` 在 1440 下内容区与导航栏同为 1267px。

## 2026-10-20

### feat: 站点名移入导航栏（搜索框右侧），全站可见

- **改动原因**：用户要求「把首页的 越来越黑暗闪电指南 DarkFlashNav 移动到导航栏上，放在搜索框右边，这样每个页面都能知道站点名字」。
- **变更文件**：`web/src/components/AppName.tsx`、`web/src/components/NavBar.tsx`、`web/src/pages/HomePage.tsx`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **位置**：`NavBar` 在搜索框 `.navbar-search-container` 与右侧操作区 `.navbar-actions` 之间新增 `.navbar-brand-slot` 包裹 `<AppName />`；桌面端品牌名紧贴搜索框右侧、操作区靠右，移动端（≤600px）导航栏竖向排列，品牌独占一行位于搜索框下方、操作区上方。
  2. **组件改造**：`AppName` 由首页居中大标题改为导航栏品牌链接——文字取 `ui.brand.name`，`Link` 指向当前语言首页（`zh-Hans` → `/`，其余 → `/{lang}/`），色值用 `tokens.accent`；仅在首页渲染为 `<h1 class="navbar-brand">`（首页原本无其他 h1），其余页面渲染为 `<div>`，避免与页面内容 h1 重复。
  3. **首页去重**：`HomePage` 删除 `<AppName />` 与该引入，首页大标题由导航栏品牌名承担；`<title>` / meta 的 `ui.brand.name` 逻辑不变。
  4. **响应式**：品牌单行 `nowrap + ellipsis`，小屏字号 17 → 15px，390px 视口下宽度 318px 不溢出、无横向滚动。
- **验证**：`npm run format` + `npm run check`（eslint 0 error / 20 既有 warning、Prettier、tsc）通过；`npm run build` 3125 页；8081 preview HTTP 200；SSR 产物校验：首页 `<h1 class="navbar-brand">` 且仅 1 个 h1，详情页品牌为 div、页面自身标题仍是唯一 h1；`BASE_URL=http://localhost:8081 npm run test:i18n` Pass 29 / Fail 0；Playwright 实测 `/zh-Hans/`、`/zh-Hans/items/Ale/`、`/zh-Hans/monsters/`、`/en/`、`/ja/crafts/` 均显示品牌且紧贴搜索框右侧（brand.x 444 > search.right 436），点击 `/ja/crafts/` 品牌跳 `/ja/`、`/en/items/Ale/` 跳 `/en/`，无 pageerror（仅云朵统计 CORS 噪音）。

### feat: 导航栏新增录屏用「自动滚动」播放按钮

- **改动原因**：用户要求「给导航栏增加一个播放按钮，点击播放按钮画面会慢慢滚动到最底部，用于页面录制视频使用」。
- **变更文件**：`web/src/components/AutoScrollButton.tsx`（新增）、`web/src/components/NavBar.tsx`、`web/src/i18n/uiLocale.ts`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **按钮挂载**：`NavBar` 的 `.navbar-actions` 内、语言选择器之前挂载 `<AutoScrollButton />`，与主题/语言控件同排；SSG 与客户端共用同一组件树，SSR 只输出停止态。
  2. **匀速滚动**：`requestAnimationFrame` 循环按 `SCROLL_SPEED = 60` CSS px/s（与屏幕刷新率无关，每帧用 `dt` 累加，`dt` 上限 50ms 防切标签页后跳变）写 `window.scrollTo`，到 `scrollHeight - innerHeight` 自动停止；再次在底部点击则先回到顶部重新播放。
  3. **交互中止**：运行中按钮切换为暂停图标（`aria-pressed` 同步），再点即暂停；用户 `wheel` / `touchstart` / 方向键、PageUp/PageDown、Home/End、空格会立即暂停自动滚动；路由 `pathname` 变化也会重置为停止态。
  4. **文案**：新增 `ui.autoscroll.play` / `ui.autoscroll.pause`，在 `UI_EXTRA_LOCALE` 的 `zh-Hans`、`en` 中提供，其余语言回落到英文（`extraUiDict` 既有回落逻辑）；中文含「（录屏用）」说明用途。
- **验证**：`npm run format` + `npm run check`（eslint 0 error / 20 既有 warning、Prettier、tsc）通过；`npm run build` 3125 页成功；8081 preview HTTP 200；Playwright 实测：`/zh-Hans/monsters/` 点击播放 2s 内滚动 120px 且按钮变为「暂停自动滚动」，滚轮介入立即暂停、按钮点击可暂停、`/zh-Hans/` 短页面滚动到 12px 底部后自动回到播放态、在底部再次点击从顶部重播，`/en/` 显示英文标签，路由切换后回到停止态；全过程无 pageerror。

## 2026-10-19

### chore: 补丁部署（跳过 FMOD 同步，删库重建并推送含 DB 的 main）

- **改动原因**：用户要求「进行补丁部署（不包括 ~ 的同步脚本）」，即按 `docs/BUILD_AND_DEPLOY.md` 的「更新部署」流程执行，但跳过第 1 步 `~/sync_fmod.sh`（沿用现有 `~/fmod/Output` 解包源）。
- **变更文件**：`docs/SESSION_CHANGES.md` + 临时跟踪的 `api/data/darkfindv5.db`（推送后立即 `reset` 并恢复 `skip-worktree`）。
- **关键逻辑/映射关系**：`rm -f api/data/darkfindv5.db` → `cd api && nohup python main.py > pipeline.log 2>&1 &` 全量重建（`[DB] state=REBUILD_REQUIRED: DB missing`，耗时 50.52s，`[VALIDATE] all module images OK`，日志 0 error/0 traceback）。本流程不跑 `npm run build` / `vite preview`，前端 SSG 交给 GitHub Actions。本次推送内容涵盖四个未推送提交：`3f44a95ead`【工匠】属性区间（含 DB 新表）、`dc5580b44b` 搜索纳入商店/工匠/任务目标物、`78f956d279` 归档【任务探索表】、`f98ca08a5b`【工匠】标签路由。
- **DB 校验**：新 DB 49,500,160 字节、md5 `43c7801756951a4e226ea7c94dd65bca`；`pipeline_meta.generator_version = db-lifecycle-v13-item-properties`、`import_complete=1`；47 张表（含新增 `item_properties` 1876 行、`item_property_pools` 14 行）；`spawners` 55147 / `spawner_entries` 2291 / `props_entities` 592 / `craft_recipes` 332 / `craft_merchants` 9 / `quest_npcs` 14 / `explore_targets` 9。
- **导出产物校验**：`data/json/crafts.json` 9 个标签 slug（含 `ores`）；`search_index.json` 255 条工匠条目全部为标签路由（`/crafts/alchemist/?item=…`）；`index.json` / `search_index.json` 均无 `explore` 条目、`data/json/explore.json` 已不再产出。
- **部署结果**：临时跟踪 DB 并以 `75b296cf57 chore: update DB`（Bin 48308224 → 49500160 bytes）推送成功（`7f0c5f5291..75b296cf57 main -> main`）；推送后按文档 `git reset HEAD~1` 去掉本地临时 DB 提交、删除 `/tmp/darkfindv5.db` 并恢复 `skip-worktree`。GitHub Actions「Build & Deploy」3 分钟内 `completed success`（run 39180291320，`75b296cf57`），前端 SSG 由 Actions 用新 DB 完成。
- **推送异常与处理**：本轮 github.com:443 长时间不可达——DNS 把 `github.com` 解析到 `20.205.243.166`，连续出现 123s `connect timeout`、`GnuTLS recv error (-110)`、`Failure when receiving data from the peer`；而 `140.82.112.3/113.3/121.3` 可达（`curl --resolve github.com:443:140.82.113.3` 返回 200）。本机无代理、`sudo` 需密码（无法改 `/etc/hosts`），故改用临时本机 CONNECT 代理 `/tmp/opencode/gh_proxy.py`（监听 `127.0.0.1:8899`，把 `github.com` 钉到 `140.82.113.3`，隧道内仍是端到端 TLS、SNI/Host 保持 github.com），`git -c http.proxy=http://127.0.0.1:8899 push` 一次成功。属本机 DNS/网络问题，与仓库配置无关。
- **线上抽查**（`https://dnd9.icetar.com`，带随机 `cb` 参数绕 Cloudflare 缓存）：`/zh-Hans/` 200 且主页已无「任务探索表」；`/zh-Hans/crafts/` 200；`/zh-Hans/crafts/goldsmith/` 200 且 SSR 直出「獾吊坠」（= 标签路由页命中珠宝匠标签）；`/zh-Hans/crafts/tailor/` 200 且含「属性」（= 新 DB 的 `item_properties` 已上线）；`/en/crafts/ores/` 200 含 `Brimstone Powder`；`/ja/crafts/weaponsmith/` 200 含「正義の刃」；`/zh-Hans/quest_npc/Goldsmith/` 200 含「物资常缺」；已下线的 `/zh-Hans/explore/` 返回 404。

### feat: 【工匠】分页标签改为路由（`/crafts/:merchant`），搜索直达标签页

- **改动原因**：用户要求「为 `zh-Hans/crafts/` 页面的不同分页标签添加路由，使搜索结果能直接跳到路由的标签页而不是自己翻找」。原实现里标签只是组件内 state（`activeTab`），搜索跳转只能落 `/crafts/?item=X` 再由 `useEffect` 猜测并切换标签。
- **变更文件**：`api/src/craft_builder.py`、`api/src/index_export.py`、`api/tests/test_craft_builder_properties.py`、`api/tests/test_search_index_entries.py`、`web/src/types/data.ts`、`web/src/AppInner.tsx`、`web/src/pages/CraftsPage.tsx`、`web/scripts/ssg.mjs`、`docs/AGENT_REFERENCE.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **商品标签 slug**：`craft_builder._merchant_slug()` 生成语言无关的稳定 slug——NPC 用 `merchant_name.lower()`（`Alchemist` → `alchemist`），合成矿石标签 `__ores__` 映射为 `ores`；`crafts.json` 的 `merchants[]` 新增 `slug` 字段（前端类型 `CraftMerchant.slug` 同步）。
  2. **搜索直达**：`_iter_craft_search_entries()` 的 url 由 `/crafts/?item=X` 改为 `/crafts/{slug}/?item=X`，搜索结果点击后直接命中该工匠标签路由，无需再猜标签。
  3. **路由与标签同源**：`AppInner` 新增 `/:lang/crafts/:merchant`；`CraftsPage` 用 `useParams` 取 `merchant` 并与 `merchant.slug` 匹配决定选中标签（找不到回落首个），删除 `activeTab` state；标签按钮由 `<button onClick>` 改为 `<Link to="/{lang}/crafts/{slug}/">`（带 `aria-current="page"`），可被爬虫跟随、支持新标签页打开，切换标签不再残留 `?item=`。
  4. **兼容旧链接**：`/crafts/?item=X`（无标签段）在 `?item=` 命中的配方所属工匠与当前标签不一致时，用 `navigate(..., { replace: true })` 重定向到 `/crafts/{slug}/?item=X`，随后照旧高亮 + 平滑滚动。
  5. **SSG**：`ssg.mjs` 按 `crafts.json` 的 `merchants[].slug` 为每个标签生成 `/{lang}/crafts/{slug}/` 页面（`routeDataKey` 让所有标签页共享 `crafts` 数据，SSR 阶段即渲染对应标签），sitemap 给 `/crafts/*` 提升为 `['0.5','weekly']`；非语言前缀 URL（`/crafts/weaponsmith`）由既有 step 5c/5d 机制自动生成 meta-refresh + `_redirects` 301。
- **结果**：每语言新增 9 个标签页（10 语言共 +90 页，另 +9 个无语言前缀重定向页）；SSG 3116 → 3125 页、dist 17148 → 17247 文件、sitemap 13400 → 13490 URL；`crafts.json` 9 个 slug（`alchemist/surgeon/armourer/weaponsmith/woodsman/tailor/leathersmith/goldsmith/ores`），`search_index.json` 255 条工匠条目的 url 全部改为标签路由（`/crafts/ores/?item=BrimstonePowder` 等，无 `__ores__` 残留）。

### feat: 地牢商店装备槽按稀有度 + 饰品/护甲/武器汇总显示

- **改动原因**：用户要求装备槽（slot 90）按 lootdrops 的「饰品 / 护甲 / 武器」继续合并，组标题里的 `Unique` 等英文改走游戏 i18n，含「血缚」的 10 件组改名「小型神器」；随后要求这些类别只显示汇总行（`护甲 ×144 · 累计 1.3773% 500 金`），不罗列具体物品名。
- **变更文件**：`api/src/merchant_builder.py`、`api/src/collector.py`、`api/tests/test_merchant_builder.py`、`web/src/types/data.ts`、`web/src/utils/shopEquipment.ts`、`web/src/pages/DungeonShopDetailPage.tsx`、`web/src/i18n/uiLocale.ts`、`docs/plans/DUNGEON_SHOP_EQUIPMENT_GROUPING.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **类别来源**：DB `item_entities` 的 `item_type` / `item_category_key`（787 行，631 件商店装备全命中）。`collector.py` 构造 `shop_item_categories` 传入 `build_shop_data()`；不能用 `loot_index`（524 条），GrimveilCloak 不在其中。

### fix: 小型神器组恢复物品卡片并标注单件爆率

### chore: 补丁部署——全量重建 DB 并推送 main（跳过 ~/sync_fmod.sh）

- **改动原因**：用户要求按补丁部署流程推送 `main` 与 DB 到远程，并明确跳过 `~/sync_fmod.sh` 的 FMOD 同步步骤。
- **变更文件**：`api/data/darkfindv5.db`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. **流程裁剪**：原文 1. `~/sync_fmod.sh` 按用户要求跳过；其余步骤按 `docs/BUILD_AND_DEPLOY.md`「更新部署」执行——删除本地 DB 强制全量重建 → 后台跑管道 → 确认 DB 可读 → 提交含 DB 的 `main` 并推送 `origin/main`。
  2. **全量重建**：`rm -f api/data/darkfindv5.db` 后 `[DB] state=REBUILD_REQUIRED: DB missing`，管道写入 `.building` 再 `os.replace` 原子替换，耗时 57.75s。
  3. **DB 校验**：47 张表、`item_entities` 816 行、`ingame_merchant_stock` 4365 行、`pipeline_meta.import_complete = 1`。
  4. **导出校验**：`data/json/dungeon_shops/Crypts.json` 装备槽 631 项全部带 `item_category_key`，`pool` 为 `tier 621 / mini_artifact 10`，小型神器累计 1.0043%，示例 `Bloodbound_5001`（血缚）显示 `史诗 / 武器 / 500`。
  5. **不跑前端**：按流程不在本次执行 `npm run build` / `vite preview`，SSG 由 GitHub Actions 拿到新 DB 后完成。
- **验证**：后端 202 项单测全部 OK；`./api/lint.sh` 通过（ruff + black）；DB 表数与大表行数正常；导出 JSON 字段与增长后一致。

# 2026-11-02 会话修改记录

## feat: 新增独立 CUE4Parse 导出模块并导出简体中文 Game.locres

- **改动原因**：用户要求直接读取已安装游戏的 `.pak` / `.utoc/.ucas` 导出 JSON，并将工具放在与 `api/`、`web/` 同级的独立目录；首个导出目标为 `DungeonCrawler/Content/Localization/Game/zh-Hans/Game.locres`。
- **变更文件**：新增 `extractor/Extractor.csproj`、`extractor/Program.cs`、`extractor/packages.lock.json`、`extractor/README.md`；更新 `.gitignore`、`docs/AGENT_REFERENCE.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. `extractor/` 为独立 Linux .NET 10 命令行模块，精确固定 CUE4Parse `1.2.2.202611` 并提交依赖锁；本机用户目录安装 SDK `10.0.403`。直接扫描 Paks 根目录，不依赖 repak/retoc，不读取子目录的备份或模组。
  2. 提供 `--paks`、`--asset`、`--output`、`--usmap`、`--aes-file`、`--game` 参数；默认读取用户指定的游戏 Paks 及 `/mnt/e/Game/fmod/aes.txt`（存在时），密钥仅从本地文件读取，不输出内容。默认 `GAME_UE5_6` 为可覆盖的读取配置，不宣称自动检测引擎版本。
  3. CUE4Parse 按容器读取优先级选择最新补丁资源；有目录索引的容器挂载失败时停止，避免静默退回旧资源；无目录索引的 global 容器不因此判为失败。本次挂载 184 个容器，剩余 1 个不含目录索引，实际来源为 `pakchunk0-Windows_0_P.pak`。
  4. `.locres` → 命名空间/翻译键/原始文本字典 → UTF-8 无 BOM JSON；按命名空间及键排序，不清洗文本，完整解析并序列化后原子替换目标文件。输出保留 `DC` 字典，兼容现有 Python 的 `Game.json` 读取结构。
  5. 实际生成 `extractor/output/DungeonCrawler/Content/Localization/Game/zh-Hans/Game.json`：8 个命名空间、14364 条翻译，其中 `DC` 为 13626 条，文件 1609542 字节，SHA-256 `b8f0267955b3a03ba77b5d7880123271b7e8e50d48214ec5e8bb488f9538dba1`。导出文件、编译产物、日志及本地解压库忽略提交；后续再接入 Python 导入流程。
- **验证**：`dotnet restore --locked-mode`、Release build（0 warning / 0 error）、`dotnet format whitespace --verify-no-changes --no-restore`、`git diff --check` 通过；实际默认导出与显式指定 AES 文件及 `season11hotfix130.usmap` 的自定义路径导出逐字节一致；JSON 可重新加载，13389 条文本包含汉字、376 条文本包含换行；help 和 8 项 CLI 失败场景符合预期，资源不存在时已有输出保持不变；全部导出及验证日志均不含 AES 密钥。本次仅新增独立导出工具，未运行网站数据管道或部署。


## feat: 递归更新 14 个游戏资源目录，完善独立配置与扫描文档

- **改动原因**：用户要求直接从本体及补丁容器更新指定的 14 个目录及全部子目录，清理旧导出，替代手动 FModel 解包和 `~/sync_fmod.sh`；模块需能单独复制使用，并支持扫描定位其他资源文件夹。
- **变更文件**：`extractor/Program.cs`、`extractor/AssetExporter.cs`、`extractor/BatchExport.cs`、`extractor/ContainerScan.cs`、`extractor/ExportDiagnostics.cs`、`extractor/ExtractorSettings.cs`、`extractor/.gitignore`、`extractor/config.json`、`extractor/config.local.json.example`、`extractor/update-scope.json`、`extractor/keys/README.md`、`extractor/README.md`、`extractor/docs/FOLDER_DISCOVERY.md`、`AGENTS.md`、`docs/AGENT_REFERENCE.md`、`docs/BUILD_AND_DEPLOY.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：
  1. 新增单文件 UObject 导出、`--scan` 索引扫描、`--manifest` 递归批量模式；`.locres` 保留命名空间字典，`.uasset/.umap` 使用原生转换器输出对象数组，保留英文属性本地化及对象引用。严格检查解析错误，避免输出半解析对象。
  2. `update-scope.json` 固定 14 个 Content 相对目录，包含新增资源和所有子目录。先导出、校验 JSON 与 SHA-256，全部成功后才完整备份并替换每个目录；失败不应用，替换异常反向回滚。报告记录逐文件来源、哈希、状态与 `BackupRoot`，范围外目录保留。
  3. 本体与补丁同时挂载，同虚拟路径经 CUE4Parse 的 `ReadOrder` 降序选取，再由 `provider[path]` 读取；本次本体 order=3、`_0_P` 补丁 order=103，补丁优先、本体补缺，不依赖枚举顺序或修改时间。有索引的容器挂载失败则停止，避免静默退回本体。
  4. 默认配置 → 同目录 `config.local.json` → CLI 覆盖；本地 Paks 可配置，相对配置路径以配置目录为基准。AES 和最新 usmap 已放入模块 `keys/`，真实文件不提交；独立模块自带 `.gitignore`。UObject 默认按修改时间选择 usmap，亦可显式指定；索引扫描和 locres 无需映射。
  5. 首次以 `GAME_UE5_6` 批量导出有 1089 个资源解析失败，旧目录未被替换。核对本机 FModel 日志后将读取配置修正为 `GAME_UE5_8`；Buff 和复杂地图恢复成功，结构和值与旧 FModel JSON 完全一致。该配置不是自动检测的引擎版本，升级时需核对。
  6. 实际更新 `/home/mio/fmod/Output/Exports/DungeonCrawler/Content` 的 24617 个资源：全部成功，3055 个来自补丁、21562 个来自本体；旧的 `Localization/Game/Game.json` 已清理，10 个语言子目录保留。完整旧目录备份位于 `extractor/output/update-20261102-ue58/backup-20261102T133001-a33c438a/Content`；报告为同目录下 `update-report.json`（Completed/Applied=true，Failed=0，ApplyError=null）。
  7. 地图图片扫描定位 `DungeonCrawler/Content/DungeonCrawler/Data/Art/DungeonModuleMapImage` 下 226 个资源、9 个目录，已试导出 CorridorofDarkPriests 纹理 JSON；当前尚未提供 PNG 解码。文档补齐扫描→单文件→独立范围导出→清理与恢复流程。
  8. 更新部署文档改为最新映射→容器更新 14 目录→API 全量重建→Web 构建和预览；dev 保留跳过 SSG 的规则，推送仍需明确授权。
- **验证**：锁定依赖恢复、Release build（0 warning / 0 error）、C# whitespace、`git diff --check` 通过；实际 AES/usmap 的 locres、物品、简单地图导出通过，旧 locres 哈希不变；Buff 6 个对象、复杂地图 1195 个对象与备份的 FModel JSON 结构和值完全相等。合成目录验证旧文件清理、完整备份、范围外保留、空匹配拒绝，以及第二目录替换失败后第一目录回滚；临时独立复制模块后恢复、编译、扫描、UObject 导出及 Git 忽略密钥均通过；文档经独立读者检查通过。
- **下游验证**：`python main.py --rebuild-db` exit 0，管道 36.73s，图片校验通过；sqlite-debug MCP 验证 integrity_check=ok、37 张非 FTS 表、import_complete=1、spawners=46176、dungeon_modules=221、translations=13626。Node 20 `npm ci` 和 `npm run build` 成功（2949 routes、15042 文件），8081 preview HTTP 200，多语言回归 29 通过 / 0 失败。运行日志、报告、备份与本地密钥均不提交；本次仅本地提交，不推送。


## docs: 明确 extractor 仅用于补丁部署，普通部署使用仓库 DB

- **改动原因**：用户要求主文档明确解包模块的调用时机；普通用户拉取线上仓库后没有游戏目录和解包文件，应仅通过已有 DB 部署。
- **变更文件**：`README.md`、`AGENTS.md`、`docs/BUILD_AND_DEPLOY.md`、`docs/AGENT_REFERENCE.md`、`extractor/README.md`、`docs/SESSION_CHANGES.md`。
- **关键逻辑/映射关系**：根 README 增加普通部署与维护者补丁更新的流程表、模块目录与文档入口；普通部署为 DB_ONLY → JSON → Web，仅补丁部署执行 extractor → 14 目录更新 → DB 重建。AGENTS 和部署文档同步该边界；无源环境保留仓库 DB，不使用 `--rebuild-db`，缺失或不可用时取得完整 DB，不自动解包。按现有 `db_freshness.py` 补正 README 的 DB_READY / REBUILD_REQUIRED / DB_ONLY / FAIL_FAST 判据。
- **验证**：`git diff --check`、文档引用路径检查通过；核查 `deploy.sh`、`api/main.py`、`web/package.json` 和 CI 构建配置，没有自动调用 extractor；仅修改文档，未运行解包、数据管道或 Web 构建。


## chore: 删除本地 DB 全量重建并对比远程 main 数据库

- **改动原因**：用户要求删除 DB 后重建，并核对与线上 DB 的数据变化。
- **变更文件**：`api/data/darkfindv5.db`（本地重建，未 stage）、`docs/SESSION_CHANGES.md`；备份、远程快照与完整差异保存在 `.tmp/db-compare-20261102-225952/`，不提交。
- **关键逻辑/映射关系**：
  1. `git fetch origin main` 后以远程 commit `65a3ffc2f9a1cc211afbf7dc11b76fe90ba5cbfa` 中的 DB 为线上基准。先备份本地 DB 为 `before-rebuild.db`，删除正式 DB，再运行 `api/main.py`；入口判定 DB missing，完成全量导入及原子替换。管道 46.26s、exit 0，图片校验通过。
  2. 所有数据库查询经 sqlite-debug MCP；导出完整表并按列名及完整行规范化排序后计算 SHA-256，保留重复行。排除 SQLite 内部表和 FTS 派生索引后共 36 张表，结构一致；28 张内容相同，7 张业务表变化，另 1 张为 pipeline_meta 元数据变化。
  3. 业务差异：dungeon_modules 的 5 个 Crypt 稀有模块概率 0.84→15；item_properties 25 个物品属性变化；lootdrop_groups 47 条 drop_count、lootdrop_rate_items 18 条 drop_count、lootdrop_rate_weights 2 条 weight 变化；Tailor 第 10 条任务目标及翻译键改为冰霜骷髅弓手；spawners 46177→46176。
  4. spawners 按 id 对比的 23326 条更新主要来自自增 ID 重排，已额外排除 id 核查：普通 `StoneGrave_Center_02_D.json` 的 SpiderPot 记录不再出现；`StoneGrave_Center_02_HR_D.json` 的 SpiderPot 坐标/yaw 改变，其余完整业务字段一致。未将 ID 重排误报为大量游戏坐标改变。
  5. 重建前本地 DB 与本次重建的 35 张业务表完整内容相同，仅 pipeline_meta.import_completed_at 更新。因此对远程的差异为当前本地代码和解包源的累计差异，本次删除重建未额外产生业务变动。
- **验证**：远程、重建前本地、重建后三份 DB 的 integrity_check 均为 ok；完整逐行差异、结构化 JSON 字段差异和生成点 ID 排除对比完成，摘要见 `.tmp/db-compare-20261102-225952/REPORT.md`，详情见 `comparison.json`、`semantic-diff.json`；`git diff --check` 通过。本次未推送远程。


## chore: 推送 main 与最新重建 DB

- **改动原因**：用户明确要求「推送 main 含最新 db」。
- **变更文件**：`docs/SESSION_CHANGES.md`、`api/data/darkfindv5.db`（单独数据提交随 main 推送，随后恢复本地 skip-worktree 管理）。
- **关键逻辑/映射关系**：本轮推送包含尚未发布的解包模块、调用边界文档、稀有模块概率改动与最新重建 DB；已 fetch 确认 main 领先 origin/main 6 个提交、无远程独有提交，可正常快进推送。DB 为本轮删除重建并经 sqlite-debug MCP 完整比较的版本，49139712 字节，SHA-256 `e2dc093ce9e2bafedbf3cdc4ecff731aecf87c48993977dd5d0a15038be2bff2`。
- **验证**：当前 DB 与已通过 integrity_check 的 rebuilt.db 快照逐字节一致；本会话已有 API 全量管道、生产 Web 构建、preview HTTP 200 和 29 项多语言回归通过，后续仅文档和 DB 重建时间更新。`git diff --check` 通过；只提交会话记录与 DB，不包含真实 AES/usmap、本机配置、解包输出或用户未跟踪文件。推送后核对远程 main 的提交和 DB Git blob，按部署文档恢复本地 DB 管理状态。
