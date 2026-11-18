# 技能/法术数据分析路径

本文固化为「任意职业技能/法术的伤害、治疗、Scaling 与属性来源」排查路径。适用于 **Skill** 与 **Spell** 两套数据，不以生命吸取为例做特判。

> 数据来源边界：本路径只做离线分析，导出物放在 `extractor/output/`（git 忽略），不得接入 `api/`、`data/` 或运行时读取链路。正常部署仍按 `docs/BUILD_AND_DEPLOY.md`，不调用解包器。

## 1. 两个目录与数据链

| 系统 | 生成数据目录（相对 `DungeonCrawler/Content/`） |
|------|-----------------------------------------------|
| Skill（技能） | `DungeonCrawler/Data/Generated/V2/Skill/Skill`、`.../Skill/SkillAbility`、`.../Skill/SkillEffect` |
| Spell（法术） | `DungeonCrawler/Data/Generated/V2/Spell/Spell`、`.../Spell/SpellAbility`、`.../Spell/SpellEffect` |
| Perk（被动） | `DungeonCrawler/Data/Generated/V2/Perk/Perk` + `.../V2/ActorStatus/StatusEffect` |

数据链固定为：

```text
Id_Skill_* / Id_Spell_*（入口 DataAsset）
  ├─ Name / Desc（本地化键）
  ├─ Classes（可用职业）
  ├─ CastingType / CostType / EffectType（GameplayTag）
  ├─ CastingTime / ChannelingDuration / ChannelingInterval / Range
  ├─ Abilities[] → Id_SkillAbility_* / Id_SpellAbility_*
  └─ CostEffect   → Id_SkillEffect_* / Id_SpellCost_*

Id_*Ability_*（Ability DataAsset）
  ├─ Class   → GA_* 蓝图
  └─ Effects[] → Id_SkillEffect_* / Id_SpellEffect_*

Id_*Effect_*（Effect DataAsset）
  ├─ EffectClass（GE_Inst_Calculation 等）
  ├─ EventTag（Event.Attack.Hit / Event.Spell.ConsumeCost）
  ├─ TargetType
  ├─ Exec* 数值字段
  └─ AssetTags（伤害/治疗类型）
```

注意：玩家口中的「技能」在数据里可能是 **Skill**、**Spell** 或 **Perk**。不要只按中文名猜目录，先看本地化键前缀：

- `Text_DesignData_Skill_Skill_<Id>` → Skill
- `Text_DesignData_Spell_Spell_<Id>` → Spell
- `Text_DesignData_Perk_Perk_<Id>` → Perk
- `Text_DataAsset_<Id>_Desc_<Id>Desc` → 技能/法术/Perk 的描述资产

例：生命吸取是 `Text_DesignData_Spell_Spell_LifeDrain`，位于 `V2/Spell`，**不在** `V2/Skill`；`V2/Skill` 的 322 个资源里没有 LifeDrain。

## 2. 从中文名定位 Id

本地化解包文件：

```text
/home/mio/fmod/Output/Exports/DungeonCrawler/Content/Localization/Game/zh-Hans/Game.json
# 或 extractor 暂存目录下的同名文件
```

```bash
grep -n '生命吸取' /home/mio/fmod/Output/Exports/DungeonCrawler/Content/Localization/Game/zh-Hans/Game.json
# 同时得到显示名与 Desc 键，例：
# Text_DesignData_Spell_Spell_LifeDrain
# Text_DataAsset_LifeDrain_Desc_LifeDrainDesc
```

拿到英文 Id 后，再进入资源定位。不要用中文名直接当文件名搜索。

## 3. 用 extractor 定位真实虚拟路径

所有命令在 `extractor/` 下执行；`config.local.json` 已配置游戏 Paks 路径。

```bash
cd /home/mio/fmod/DarkFindV5/extractor
~/.dotnet/dotnet bin/Release/net10.0/Extractor.dll --scan LifeDrain
```

`--scan` 接受关键字或虚拟目录，会列出文件夹、文件和来源容器。也可直接扫描整个系统目录：

```bash
~/.dotnet/dotnet bin/Release/net10.0/Extractor.dll \
  --scan 'DungeonCrawler/Content/DungeonCrawler/Data/Generated/V2/Spell'
```

长扫描/批量导出必须后台运行并读日志，禁止前台等待：

```bash
nohup setsid ~/.dotnet/dotnet bin/Release/net10.0/Extractor.dll \
  --scan LifeDrain > scan-livedrain.log 2>&1 < /dev/null &
tail -n 40 scan-livedrain.log
```

判断完成以日志出现 `Scan: ...; files=N` 为准；批量导出以 `Batch complete` 且 `failed=0` 为准。

## 4. 导出入口、Ability、Effect

单文件导出：

```bash
~/.dotnet/dotnet bin/Release/net10.0/Extractor.dll \
  --asset 'DungeonCrawler/Content/DungeonCrawler/Data/Generated/V2/Spell/SpellEffect/Id_SpellEffect_LifeDrain_Hit.uasset' \
  --output output/livedrain/Id_SpellEffect_LifeDrain_Hit.json
```

至少导出这四类文件：

1. 入口：`Id_Skill_*` / `Id_Spell_*`
2. Ability：`Id_SkillAbility_*` / `Id_SpellAbility_*`
3. Effect：`Id_SkillEffect_*` / `Id_SpellEffect_*`、`Id_SpellCost_*`
4. 蓝图（可选）：`Skill/<Id>/GA_*`、`Spell/<Id>/GA_*`，以及 `Data/DataAsset/...` 下的 Art/Desc 资产

Perk 另加：`Id_Perk_*` → `Id_ActorStatusEffect_*` → `GE_*` 蓝图。

批量导出用 manifest，一次挂载容器，避免逐文件重复启动：

```json
{
  "root": "output/update/Content",
  "folders": [
    "DungeonCrawler/Data/Generated/V2/Spell",
    "DungeonCrawler/Data/Generated/V2/Skill"
  ]
}
```

```bash
nohup setsid ~/.dotnet/dotnet bin/Release/net10.0/Extractor.dll \
  --manifest spellprobe-manifest.json \
  --output-root output/spellprobe \
  --report output/spellprobe-report.json > spellprobe.log 2>&1 < /dev/null &
```

## 5. 关键字段与判定

### 5.1 Effect 数据资产

| 字段 | 含义 |
|------|------|
| `ExecMagicalDamageBase` / `ExecPhysicalDamageBase` | 每跳/每次命中的基础伤害 |
| `ExecMagicalHealBase` / `ExecPhysicalHealBase` | 基础治疗量 |
| `ExecAttributeBonusRatio` | Attribute Bonus Ratio / Scaling，**千分比**：1000 = 1.0，250 = 0.25 |
| `ExecHealthCost` | 生命消耗 |
| `ExecHealthCostByMaxHealthRatio` | 按最大生命比例的生命消耗 |
| `ExecAddHealthByMaxHealthRatio` | 按最大生命比例的治疗/伤害 |
| `ExecAddRecoverableHealth` | 可恢复生命 |
| `ExecImpactPower` / `ExecKnockback*` | 冲击力/击退 |
| `ExecDamageWeaponRatio` | 武器伤害占比 |
| `AssetTags` | 伤害/治疗类型，如 `Type.Damage.Magical.Evil`、`Type.Heal.Magical`、`Type.Damage.HealthCost` |
| `EventTag` | 触发事件，如 `Event.Attack.Hit`、`Event.Spell.ConsumeCost` |

**Scaling 不是角色属性。** `ExecAttributeBonusRatio` 缩放的是：

- 所有吃加成的平坦伤害/治疗来源（`MagicalDamageBase`、`PhysicalDamageBase`、Healing Add 等）
- Power Bonus（`MagicalDamageMod` / `PhysicalDamageMod`）

不缩放：

- 核心属性本身（Will、Knowledge、`MagicalPower` 等）
- Healing Mod（`MagicalHealMod` / `PhysicalHealMod`）
- 命中部位、减伤、穿透等外部修正

### 5.2 属性映射（ItemPropertyType → SetByCaller）

| 玩家属性 | SetByCaller / 属性 | 说明 |
|----------|--------------------|------|
| 魔法伤害 | `MagicalDamageBase` | 法杖/法术书/水晶球提供的平坦魔法伤害 |
| 魔法伤害加成 | `MagicalDamageMod` | Power Bonus；ItemProperty 的 `ValueRatio: 0.001` 表示千分比 |
| 魔法强度 | `MagicalPower` | 由 Will 推导，再换算成 Magic Power Bonus |
| 魔法治疗 | `MagicalHealBase` | 平坦魔法治疗 |
| 魔法治疗加成 | `MagicalHealMod` | Healing Mod，用于所有治疗来源 |
| 物理伤害/物理强度/物理治疗 | `PhysicalDamageBase` / `PhysicalDamageMod` / `PhysicalHealBase` | 物理侧同名规则 |

### 5.3 当前版本公式

伤害（单跳）：

```text
(Base + Σ平坦魔法伤害 × Scaling)
× (1 + Magic Power Bonus × Scaling)
× 其他增伤 × (1 - 减伤) ...
```

治疗：

```text
(BaseHeal + Healing Add × Scaling)
× (1 + Power Bonus × Scaling)
× (1 + Healing Mod)
```

吸血（Life Steal）：

```text
治疗量 = 造成的伤害（按减免前） × (1 + Healing Mod)
```

## 6. 已验证案例（作为对照）

生命吸取（Warlock Spell）：

- 入口：`Id_Spell_LifeDrain`（`CastingType=Channeling`、`CostType=Health`、`EffectType=Heal`、`ChannelingDuration=7.5`、`ChannelingInterval=1.0`）
- Effect：`Id_SpellEffect_LifeDrain_Hit`
  - `ExecMagicalDamageBase: 5`
  - `ExecAttributeBonusRatio: 250` → 25% Scaling
  - `AssetTags: Type.Damage.Magical.Evil`
- 结论：0.25 是 Scaling，不是 MagicalPower 属性。它按 25% 缩放「平坦魔法伤害」与「魔法强度加成」，不缩放 Will/MagicalPower 本身。
- 吸血：治疗 = 伤害的 100%，仅受 Healing Mod 影响。

吸血鬼（Warlock Perk）：

- `Id_ActorStatusEffect_Vampirism` → `MagicalHealMod: 200`（千分比 = 20%）
- `GE_Vampirism` 继承 `GE_Inf_MagicalHealMod`
- 结论：不改变 100% 吸血转化率，只把最终治疗乘以 `1.2`；该 20% 不受技能 0.25 Scaling 缩减。

## 7. 复用到其他职业技能的清单

1. 用中文名查 `Game.json`，得到 `Text_DesignData_{Skill|Spell|Perk}_*` 键。
2. 由键前缀判定是 Skill、Spell 还是 Perk；不要先入为主。
3. 用 `--scan <英文 Id>` 定位真实虚拟路径（忽略 FX、音效、图标）。
4. 导出入口 DataAsset、Ability DataAsset、Effect DataAsset；Perk 再导出 StatusEffect 与 GE。
5. 读 `Exec*` 字段、`AssetTags`、`EventTag`、`CastingType`、`CostType`。
6. 用 5.2 的映射表判断它吃哪些属性；用 5.3 复算。
7. 需要交叉验证时，对照同类技能（如 LesserHeal 的 `ExecMagicalHealBase: 20` / `ExecAttributeBonusRatio: 1000`）或游戏内实测。
8. 在分析记录中写明：数据文件、关键字段、Scaling 值、属性来源、治疗/吸血规则。

## 8. 常见坑

- **中文名同名多义**：吸血鬼是 Perk，不是主动技能；生命吸取是 Spell，不是 Skill。
- **`ExecAttributeBonusRatio` 不是百分比**：250 是 0.25，不是 250%。
- **不要把 Scaling 当成角色属性**：核心属性（Will / MagicalPower）不参与缩放；这是常见误解。
- **Healing Mod 不参与 Scaling**：Vampirism 的 20% 全额生效，不被 0.25 缩减。
- **蓝图导出只有局部变量名**：K2 节点和常量在 cooked bytecode 中，JSON 里看不到 0.25 之类的字面量；结论应来自 Effect DataAsset 或游戏内/同类资产验证，不要从蓝图变量名猜常量。
- **导出物不入库**：`extractor/output/` 仅作分析现场，禁止提交；不要修改 `data/` 下自动生成文件。

## 9. 相关文档

- [解包器说明](../extractor/README.md)
- [目录发现](../extractor/docs/FOLDER_DISCOVERY.md)
- [数据管道参考](REFERENCE_DATA_PIPELINE.md)
- 外部校验（可能随版本变化）：[Scaling](https://darkanddarker.wiki.spellsandguns.com/index.php?title=Scaling)、[Damage](https://darkanddarker.wiki.spellsandguns.com/index.php?title=Damage)、[Healing](https://darkanddarker.wiki.spellsandguns.com/index.php?title=Healing)
