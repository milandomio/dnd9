import json
from decimal import Decimal

from config import LOOTDROP_DIR, LOOTDROP_GROUP_DIR, LOOTDROP_RATE_DIR, MAPS_DIR, SPAWNER_DIR
from drop_rate import _round_rate
from graded_ore_rates import ORE_POOL_GROUPS, ore_item_chances

from .._helpers import load_json_dir, ue_asset_base_name
from .spawner_coordinates import extract_all_spawners

_SPAWNER_PREFIXES = [
    "Id_Spawner_New_Monster_",
    "Id_Spawner_New_Props_",
    "Id_Spawner_New_LootDrop_",
    "Id_Spawner_New_Lootdrop_",
    "Id_Spawner_Monster_",
    "Id_Spawner_Props_",
    "Id_Spawner_LootDrop_",
    "Id_Spawner_Lootdrop_",
    "Id_Spawner_New_NPC_",
    "Id_Spawner_NPC_",
    "Id_Spawner_New_",
    "Id_Spawner_",
]


class SpawnersImporter:
    def __init__(self, conn):
        self.conn = conn

    def import_spawner_fallback_entities(self) -> dict[str, int]:
        c = self.conn.cursor()
        c.execute("SELECT item_name FROM item_entities")
        existing_items = {r["item_name"] for r in c.fetchall()}
        c.execute("SELECT monster_name FROM monster_entities")
        existing_monsters = {r["monster_name"] for r in c.fetchall()}
        c.execute("SELECT asset_name FROM props_entities")
        existing_props = {r["asset_name"] for r in c.fetchall()}
        c.execute(
            "SELECT DISTINCT keyword, spawner_type FROM spawners WHERE spawner_type IN ('item', 'monster', 'props')"
        )
        spawner_keywords = c.fetchall()
        added = {"item": 0, "monster": 0, "props": 0}
        item_rows = []
        monster_rows = []
        props_rows = []
        for row in spawner_keywords:
            keyword = row["keyword"]
            stype = row["spawner_type"]
            if stype == "item" and keyword not in existing_items:
                item_rows.append((keyword, keyword, ""))
                existing_items.add(keyword)
            elif stype == "monster" and keyword not in existing_monsters:
                monster_rows.append((keyword, keyword, ""))
                existing_monsters.add(keyword)
            elif stype == "props" and keyword not in existing_props:
                props_rows.append((keyword, keyword, ""))
                existing_props.add(keyword)
        if item_rows:
            c.executemany(
                "INSERT OR IGNORE INTO item_entities (item_name, raw_name, translation_key) VALUES (?, ?, ?)",
                item_rows,
            )
            added["item"] = len(item_rows)
        if monster_rows:
            c.executemany(
                "INSERT OR IGNORE INTO monster_entities (monster_name, raw_name, translation_key) VALUES (?, ?, ?)",
                monster_rows,
            )
            added["monster"] = len(monster_rows)
        if props_rows:
            c.executemany(
                "INSERT OR IGNORE INTO props_entities (asset_name, raw_name, translation_key) VALUES (?, ?, ?)",
                props_rows,
            )
            added["props"] = len(props_rows)
        self.conn.commit()
        if added["item"] > 0:
            self._rebuild_fts("items_fts")
        if added["monster"] > 0:
            self._rebuild_fts("monsters_fts")
        return added

    def import_spawner_entries(self) -> int:
        c = self.conn.cursor()
        c.execute("DELETE FROM spawner_entries")
        rows = []
        if not SPAWNER_DIR.exists():
            return 0
        for fp in sorted(SPAWNER_DIR.glob("*.json")):
            try:
                with open(fp, encoding="utf-8") as f:
                    data = json.load(f)
            except Exception:
                continue
            if not isinstance(data, list) or not data:
                continue
            entry = data[0]
            if entry.get("Type") != "DCSpawnerDataAsset":
                continue
            name = entry.get("Name", "")
            if not name:
                continue
            keyword = name
            for prefix in _SPAWNER_PREFIXES:
                if keyword.startswith(prefix):
                    keyword = keyword[len(prefix) :]
                    break
            props = entry.get("Properties", {}) or {}
            items = props.get("SpawnerItemArray", []) or []
            _total_pool = max(sum(item.get("SpawnRate", 10000) for item in items), 1)
            _suffix_totals: dict[tuple[int, int], int] = {}
            for item in items:
                dg_list = item.get("DungeonGrades", []) or []
                if dg_list:
                    suffixes = set()
                    for g in dg_list:
                        mode_id = g // 1000 if g >= 1000 else 1
                        suffixes.add((mode_id, g % 1000))
                    sr = item.get("SpawnRate", 10000)
                    for s in suffixes:
                        _suffix_totals[s] = _suffix_totals.get(s, 0) + sr
            for item in items:
                ldg = item.get("LootDropGroupId", {}) or {}
                ldg_path = ldg.get("AssetPathName", "")
                raw_rate = item.get("SpawnRate", 10000)
                dungeon_grades = item.get("DungeonGrades", []) or []
                session_spawn_limit = item.get("SessionSpawnLimit") or 0
                if not isinstance(session_spawn_limit, int):
                    session_spawn_limit = 0
                entity_name = ""
                for id_key in ("MonsterId", "PropsId"):
                    id_path = (item.get(id_key, {}) or {}).get("AssetPathName", "")
                    if id_path:
                        raw = ue_asset_base_name(id_path) or ""
                        entity_name = raw.removeprefix("Id_Monster_").removeprefix("Id_Props_")
                        break
                if dungeon_grades:
                    _suffixes = set()
                    for g in dungeon_grades:
                        mode_id = g // 1000 if g >= 1000 else 1
                        _suffixes.add((mode_id, g % 1000))
                    _rates = [float(Decimal(str(100 * raw_rate)) / Decimal(str(_suffix_totals[s]))) for s in _suffixes]
                    spawn_rate = min(_round_rate(min(_rates)), 100.0)
                elif len(items) > 1:
                    spawn_rate = min(
                        _round_rate(float(Decimal(str(100 * raw_rate)) / Decimal(str(_total_pool)))), 100.0
                    )
                else:
                    spawn_rate = min(_round_rate(float(Decimal(str(100 * raw_rate)) / Decimal("10000"))), 100.0)
                # Spawners without a lootdrop group (decorative props, NPCs) still
                # describe which entity they place. Keep those rows so the spawned
                # entity can be resolved downstream: the map keyword is the
                # *spawner asset* name (e.g. CursedStatue01) while the real entity
                # is the referenced PropsId (StatueCursedPower).
                if not ldg_path:
                    if entity_name:
                        if session_spawn_limit > 0:
                            spawn_rate = 100.0
                        rows.append(
                            (keyword, entity_name, spawn_rate, json.dumps(dungeon_grades), "", session_spawn_limit)
                        )
                    continue
                ldg_id = ue_asset_base_name(ldg_path) or ""
                rows.append(
                    (
                        keyword,
                        entity_name,
                        spawn_rate,
                        json.dumps(dungeon_grades),
                        ldg_id,
                        session_spawn_limit,
                    )
                )
        c.executemany(
            "INSERT INTO spawner_entries (spawner_keyword, entity_name, spawn_rate, dungeon_grades, lootdrop_group_id, session_spawn_limit) VALUES (?, ?, ?, ?, ?, ?)",
            rows,
        )
        self.conn.commit()
        return len(rows)

    def extract_spawners(
        self, has_lootdrop_map: dict[str, bool], multi_entity_spawners: dict[str, list[dict]]
    ) -> list[dict]:
        spawners = extract_all_spawners(
            MAPS_DIR,
            has_lootdrop_map=has_lootdrop_map,
            multi_entity_spawners=multi_entity_spawners,
        )
        return self._filter_to_collected_modules(spawners)

    def _filter_to_collected_modules(self, spawners: list[dict]) -> list[dict]:
        # MAPS_DIR contains modules beyond the random dungeon pool selected for
        # this profile. Filter spawners against the imported module list so
        # coordinates and drop-rate lookups use the same pool.
        c = self.conn.cursor()
        c.execute("SELECT module_name FROM dungeon_modules")
        collected = {row[0] for row in c.fetchall()}
        if not collected:
            return spawners
        kept = [s for s in spawners if s.get("map_base") in collected]
        dropped = len(spawners) - len(kept)
        if dropped:
            print(f"  filtered {dropped} spawners outside collected modules")
        return kept

    def import_lootdrop_groups(self) -> int:
        c = self.conn.cursor()
        c.execute("DELETE FROM lootdrop_groups")
        rows = []
        files = load_json_dir(LOOTDROP_GROUP_DIR)
        for stem, data_list in files.items():
            if not data_list:
                continue
            props = data_list[0].get("Properties", {}) or {}
            group_items = props.get("LootDropGroupItemArray", []) or []
            for gi in group_items:
                ld_path = (gi.get("LootDropId", {}) or {}).get("AssetPathName", "")
                lr_path = (gi.get("LootDropRateId", {}) or {}).get("AssetPathName", "")
                if not ld_path:
                    continue
                ld_id = ue_asset_base_name(ld_path) or ""
                lr_id = ue_asset_base_name(lr_path) if lr_path else ""
                grade = gi.get("DungeonGrade", 0)
                count = gi.get("LootDropCount", 1)
                rows.append((stem, grade, ld_id, lr_id, count))
        c.executemany(
            "INSERT INTO lootdrop_groups (group_id, dungeon_grade, lootdrop_id, lootdrop_rate_id, drop_count) VALUES (?, ?, ?, ?, ?)",
            rows,
        )
        self.conn.commit()
        return len(rows)

    def import_lootdrop_rate_items(self) -> int:
        c = self.conn.cursor()
        c.execute("DELETE FROM lootdrop_rate_items")
        rows = []
        files = load_json_dir(LOOTDROP_DIR)
        for stem, data_list in files.items():
            if not data_list:
                continue
            props = data_list[0].get("Properties", {}) or {}
            ld_items = props.get("LootDropItemArray", []) or []
            for li in ld_items:
                item_path = (li.get("ItemId", {}) or {}).get("AssetPathName", "")
                if not item_path:
                    continue
                raw_name = ue_asset_base_name(item_path) or ""
                item_name = raw_name.removeprefix("Id_Item_")
                luck_grade = li.get("LuckGrade", 0)
                count = li.get("ItemCount", 1)
                rows.append((stem, item_name, luck_grade, count))
        # Preserve every concrete variant referenced by LootDropItemArray. Collapsing
        # a family to one representative loses which qualities can actually drop.
        deduped = {
            (stem, item_name, luck_grade): (stem, item_name, luck_grade, count)
            for stem, item_name, luck_grade, count in rows
        }
        c.executemany(
            "INSERT INTO lootdrop_rate_items (lootdrop_id, item_name, luck_grade, drop_count) VALUES (?, ?, ?, ?)",
            deduped.values(),
        )
        self.conn.commit()
        return len(deduped)

    def import_lootdrop_rate_weights(self) -> int:
        c = self.conn.cursor()
        c.execute("DELETE FROM lootdrop_rate_weights")
        rows = []
        files = load_json_dir(LOOTDROP_RATE_DIR)
        for stem, data_list in files.items():
            if not data_list:
                continue
            props = data_list[0].get("Properties", {}) or {}
            rate_items = props.get("LootDropRateItemArray", []) or []
            for ri in rate_items:
                grade = ri.get("LuckGrade", 0)
                weight = ri.get("DropRate", 0)
                rows.append((stem, grade, weight))
        c.executemany(
            "INSERT INTO lootdrop_rate_weights (rate_id, luck_grade, weight) VALUES (?, ?, ?)",
            rows,
        )
        c.execute("DELETE FROM graded_ore_drop_rates")
        pool_links = c.execute(
            "SELECT DISTINCT group_id, lootdrop_id, lootdrop_rate_id FROM lootdrop_groups WHERE drop_count > 0"
        ).fetchall()
        ore_pools = load_json_dir(LOOTDROP_DIR)
        ore_rows = []
        for group_id, pool_id, rate_id in pool_links:
            prefix = "id_lootdrop_gradedore_"
            if not pool_id.lower().startswith(prefix):
                continue
            map_group = ORE_POOL_GROUPS.get(pool_id.lower()[len(prefix) :])
            pool = ore_pools.get(pool_id)
            rate_asset = files.get(rate_id)
            if not (map_group and pool and rate_asset):
                continue
            items = pool[0].get("Properties", {}).get("LootDropItemArray", [])
            rates = rate_asset[0].get("Properties", {}).get("LootDropRateItemArray", [])
            for rate in rates:
                grade = rate.get("DungeonGrade", 0)
                if grade <= 0 or rate.get("Scope") != "EDCLootDropRateScope::DungeonGrade":
                    continue
                for item, chance in ore_item_chances(items, rate).items():
                    ore_rows.append((group_id, map_group, grade, item, chance))
        c.executemany("INSERT INTO graded_ore_drop_rates VALUES (?, ?, ?, ?, ?)", ore_rows)
        self.conn.commit()
        return len(rows)

    def _rebuild_fts(self, fts_table: str):
        c = self.conn.cursor()
        c.execute(f"INSERT INTO {fts_table}({fts_table}) VALUES('rebuild')")
        self.conn.commit()
