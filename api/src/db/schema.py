import sqlite3


class SchemaManager:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn

    def create_tables(self):
        c = self.conn.cursor()
        c.executescript("""
            CREATE TABLE IF NOT EXISTS item_entities (
                item_name TEXT PRIMARY KEY,
                raw_name TEXT NOT NULL,
                translation_key TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL DEFAULT '',
                variant_count INTEGER NOT NULL DEFAULT 1,
                item_type TEXT NOT NULL DEFAULT '',
                item_category_key TEXT NOT NULL DEFAULT '',
                item_subtype_keys TEXT NOT NULL DEFAULT '[]',
                item_slot_key TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS monster_entities (
                monster_name TEXT PRIMARY KEY,
                raw_name TEXT NOT NULL,
                translation_key TEXT NOT NULL DEFAULT '',
                class_type TEXT NOT NULL DEFAULT '',
                race TEXT NOT NULL DEFAULT '',
                races TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS props_entities (
                asset_name TEXT PRIMARY KEY,
                raw_name TEXT NOT NULL,
                translation_key TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS props_tag_index (
                tag_name TEXT PRIMARY KEY,
                translation_key TEXT NOT NULL DEFAULT '',
                source_string TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS dungeon_modules (
                module_name TEXT PRIMARY KEY,
                translation_key TEXT NOT NULL DEFAULT '',
                module_group TEXT NOT NULL DEFAULT '',
                size_x INTEGER DEFAULT 1,
                size_y INTEGER DEFAULT 1,
                sl_base_name TEXT NOT NULL DEFAULT '',
                map_image_name TEXT NOT NULL DEFAULT '',
                aliases TEXT NOT NULL DEFAULT '[]',
                rotation REAL DEFAULT 270,
                is_edge INTEGER NOT NULL DEFAULT 0,
                is_corner INTEGER NOT NULL DEFAULT 0,
                is_rare INTEGER NOT NULL DEFAULT 0,
                spawn_rate REAL NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS lootdrop_items (
                item_name TEXT NOT NULL,
                monster_name TEXT NOT NULL,
                lootdrop_name TEXT NOT NULL DEFAULT '',
                PRIMARY KEY (item_name, monster_name)
            );

            CREATE TABLE IF NOT EXISTS ingame_merchants (
                merchant_name TEXT PRIMARY KEY,
                translation_key TEXT NOT NULL DEFAULT '',
                greeting_key TEXT NOT NULL DEFAULT '',
                npc_id TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS ingame_merchant_variants (
                variant_id TEXT PRIMARY KEY,
                merchant_name TEXT NOT NULL,
                region TEXT NOT NULL DEFAULT '',
                difficulty TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS ingame_merchant_stock (
                variant_id TEXT NOT NULL,
                slot_index INTEGER NOT NULL,
                item_name TEXT NOT NULL,
                item_count INTEGER NOT NULL DEFAULT 1,
                item_rate INTEGER NOT NULL DEFAULT 0,
                stock INTEGER NOT NULL DEFAULT 0,
                price INTEGER NOT NULL DEFAULT 0,
                currency TEXT NOT NULL DEFAULT '',
                PRIMARY KEY (variant_id, slot_index, item_name)
            );

            -- Consumable numbers live in gameplay-effect assets, which only the
            -- importer may read. Persist the resolved summary here so exports
            -- (including CI, which has no game extract) stay DB-only.
            CREATE TABLE IF NOT EXISTS item_effects (
                item_name TEXT PRIMARY KEY,
                effect_json TEXT NOT NULL DEFAULT ''
            );

            -- Light sources (lanterns, torches, ...) carry FuelSeconds and
            -- LightAreaRadius on the item asset. Only the importer may read the
            -- game extract, so persist one row per quality variant here for the
            -- DB-only 【灯】 export.
            CREATE TABLE IF NOT EXISTS light_items (
                raw_name TEXT PRIMARY KEY,
                item_name TEXT NOT NULL,
                rarity TEXT NOT NULL DEFAULT '',
                fuel_seconds REAL NOT NULL DEFAULT 0,
                light_area_radius REAL NOT NULL DEFAULT 0
            );

            -- World props that emit light (braziers, wall lamps, candles, ...).
            -- They carry a FuelSeconds / FuelSecondsMax burn window but no
            -- LightAreaRadius, so they surface on the 【灯】 "环境" tab instead of
            -- the item list. Persisted at import time to keep the export DB-only.
            CREATE TABLE IF NOT EXISTS environment_lights (
                raw_name TEXT PRIMARY KEY,
                item_name TEXT NOT NULL DEFAULT '',
                translation_key TEXT NOT NULL DEFAULT '',
                fuel_seconds REAL NOT NULL DEFAULT 0,
                fuel_seconds_max REAL NOT NULL DEFAULT 0,
                only_in_swarm INTEGER NOT NULL DEFAULT 0
            );

            -- Tavern crafting merchants (V2/Merchant/Merchant) that serve the
            -- Craft service. `kind` is 'npc' for real NPCs and 'ores' for the
            -- synthetic 【矿类】 tab that owns the pure ore/coin refining
            -- recipes, which carry no merchant reference in the game data.
            CREATE TABLE IF NOT EXISTS craft_merchants (
                merchant_name TEXT PRIMARY KEY,
                kind TEXT NOT NULL DEFAULT 'npc',
                translation_key TEXT NOT NULL DEFAULT '',
                sort_order INTEGER NOT NULL DEFAULT 0
            );

            -- One row per StockCraft recipe. Quality-suffixed output names are
            -- folded (VoidBlade_5001 -> VoidBlade) so the 【工匠】 page can group
            -- the same item across rarities; the raw name keeps the tier.
            -- requirements_json is [{"name", "raw_name", "rarity", "amount"}, ...].
            -- ``merchant_name`` is ``__ores__`` for pure ore/coin refining, which
            -- the game data ties to no merchant (see importers/crafts.py).
            CREATE TABLE IF NOT EXISTS craft_recipes (
                recipe_id TEXT PRIMARY KEY,
                merchant_name TEXT NOT NULL,
                unique_id INTEGER NOT NULL DEFAULT 0,
                output_raw_name TEXT NOT NULL DEFAULT '',
                output_item_name TEXT NOT NULL DEFAULT '',
                output_rarity TEXT NOT NULL DEFAULT '',
                requirements_json TEXT NOT NULL DEFAULT '[]',
                conversation_key TEXT NOT NULL DEFAULT '',
                craft_complete_key TEXT NOT NULL DEFAULT ''
            );

            CREATE INDEX IF NOT EXISTS idx_craft_recipes_merchant
                ON craft_recipes (merchant_name, unique_id);

            -- Item stat lines (armour rating, weapon damage, ...) resolved from
            -- the ItemProperty assets at import time; the numbers only exist in
            -- the game extract, and CI builds have none, so the 【工匠】 export
            -- reads them back from here.
            -- ``primary_json`` is [{"type", "key", "ratio", "min", "max"}, ...].
            CREATE TABLE IF NOT EXISTS item_properties (
                raw_name TEXT PRIMARY KEY,
                primary_json TEXT NOT NULL DEFAULT '[]',
                secondary_pool TEXT NOT NULL DEFAULT '',
                secondary_rolls INTEGER NOT NULL DEFAULT 0
            );

            -- Random stat pools (one asset per equipment slot) shared by many
            -- items, stored once so items reference them by name.
            -- ``entries_json`` matches a primary row plus its draw ``rate``.
            CREATE TABLE IF NOT EXISTS item_property_pools (
                pool_name TEXT PRIMARY KEY,
                entries_json TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS spawners (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                keyword TEXT NOT NULL,
                original_keyword TEXT NOT NULL DEFAULT '',
                spawner_type TEXT NOT NULL DEFAULT 'unknown',
                has_lootdrop INTEGER NOT NULL DEFAULT 0,
                x REAL NOT NULL,
                y REAL NOT NULL,
                z REAL NOT NULL,
                yaw REAL NOT NULL DEFAULT 0.0,
                json_filename TEXT NOT NULL,
                module_type TEXT DEFAULT '',
                version TEXT NOT NULL DEFAULT '',
                map_base TEXT NOT NULL DEFAULT '',
                group_parent TEXT NOT NULL DEFAULT '',
                is_container INTEGER NOT NULL DEFAULT 0
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS items_fts USING fts5(
                item_name, translation_key, category,
                content='item_entities',
                content_rowid='rowid',
                tokenize='unicode61'
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS monsters_fts USING fts5(
                monster_name, translation_key,
                content='monster_entities',
                content_rowid='rowid',
                tokenize='unicode61'
            );

            CREATE TABLE IF NOT EXISTS translations (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS quest_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_name TEXT NOT NULL,
                item_translation TEXT NOT NULL DEFAULT '',
                npc_name TEXT NOT NULL,
                npc_name_cn TEXT NOT NULL DEFAULT '',
                quest_number INTEGER NOT NULL DEFAULT 0,
                count INTEGER NOT NULL DEFAULT 1,
                rarity TEXT NOT NULL DEFAULT '',
                is_loot TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS quest_npcs (
                npc_name TEXT PRIMARY KEY,
                npc_name_display TEXT NOT NULL DEFAULT '',
                quest_count INTEGER NOT NULL DEFAULT 0,
                category TEXT NOT NULL DEFAULT '',
                quests_json TEXT NOT NULL DEFAULT '[]'
            );

            CREATE TABLE IF NOT EXISTS explore_targets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL DEFAULT '',
                module_name TEXT NOT NULL DEFAULT '',
                module_translation_key TEXT NOT NULL DEFAULT '',
                quest_id TEXT NOT NULL DEFAULT '',
                quest_title TEXT NOT NULL DEFAULT '',
                quest_translation_key TEXT NOT NULL DEFAULT '',
                quest_number INTEGER NOT NULL DEFAULT 0,
                npc_name TEXT NOT NULL DEFAULT '',
                npc_name_display TEXT NOT NULL DEFAULT '',
                npc_translation_key TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS spawner_entries (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                spawner_keyword TEXT NOT NULL,
                entity_name TEXT NOT NULL DEFAULT '',
                spawn_rate REAL NOT NULL DEFAULT 100.0,
                dungeon_grades TEXT NOT NULL DEFAULT '[]',
                lootdrop_group_id TEXT NOT NULL DEFAULT '',
                session_spawn_limit INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS lootdrop_groups (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                group_id TEXT NOT NULL,
                dungeon_grade INTEGER NOT NULL DEFAULT 0,
                lootdrop_id TEXT NOT NULL DEFAULT '',
                lootdrop_rate_id TEXT NOT NULL DEFAULT '',
                drop_count INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS lootdrop_rate_items (
                lootdrop_id TEXT NOT NULL,
                item_name TEXT NOT NULL,
                luck_grade INTEGER NOT NULL DEFAULT 0,
                drop_count INTEGER NOT NULL DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS lootdrop_rate_weights (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                rate_id TEXT NOT NULL,
                luck_grade INTEGER NOT NULL DEFAULT 0,
                weight INTEGER NOT NULL DEFAULT 0
            );
            CREATE INDEX IF NOT EXISTS idx_lrw_rate_grade ON lootdrop_rate_weights (rate_id, luck_grade);

            CREATE TABLE IF NOT EXISTS graded_ore_drop_rates (
                group_id TEXT NOT NULL,
                map_group TEXT NOT NULL,
                dungeon_grade INTEGER NOT NULL,
                item_name TEXT NOT NULL,
                chance REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS mutually_exclusive_groups (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                map_base TEXT NOT NULL,
                json_filename TEXT NOT NULL,
                group_name TEXT NOT NULL,
                search_term TEXT NOT NULL DEFAULT '',
                spawner_count INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS pipeline_meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL DEFAULT ''
            );
        """)
        self._migrate_item_entities_table()
        self._migrate_monster_entities_table()
        self._migrate_spawners_table()
        self._migrate_explore_targets_table()
        self._migrate_dungeon_modules_table()
        self.conn.commit()

    def ensure_translation_table(self, lang: str):
        c = self.conn.cursor()
        table = f"translations_{lang.replace('-', '_')}"
        c.execute(f"""
            CREATE TABLE IF NOT EXISTS {table} (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL DEFAULT ''
            )
        """)
        self.conn.commit()
        return table

    def _migrate_spawners_table(self):
        c = self.conn.cursor()
        c.execute("PRAGMA table_info(spawners)")
        columns = [row[1] for row in c.fetchall()]
        if "has_lootdrop" not in columns:
            c.execute("ALTER TABLE spawners ADD COLUMN has_lootdrop INTEGER NOT NULL DEFAULT 0")
        if "group_parent" not in columns:
            c.execute("ALTER TABLE spawners ADD COLUMN group_parent TEXT NOT NULL DEFAULT ''")
        if "sub_group_parent" not in columns:
            c.execute("ALTER TABLE spawners ADD COLUMN sub_group_parent TEXT NOT NULL DEFAULT ''")
        if "is_container" not in columns:
            c.execute("ALTER TABLE spawners ADD COLUMN is_container INTEGER NOT NULL DEFAULT 0")

    def _migrate_item_entities_table(self):
        c = self.conn.cursor()
        c.execute("PRAGMA table_info(item_entities)")
        columns = {row[1] for row in c.fetchall()}
        for column, definition in (
            ("item_type", "TEXT NOT NULL DEFAULT ''"),
            ("item_category_key", "TEXT NOT NULL DEFAULT ''"),
            ("item_subtype_keys", "TEXT NOT NULL DEFAULT '[]'"),
            ("item_slot_key", "TEXT NOT NULL DEFAULT ''"),
        ):
            if column not in columns:
                c.execute(f"ALTER TABLE item_entities ADD COLUMN {column} {definition}")

    def _migrate_monster_entities_table(self):
        c = self.conn.cursor()
        c.execute("PRAGMA table_info(monster_entities)")
        columns = {row[1] for row in c.fetchall()}
        if "class_type" not in columns:
            c.execute("ALTER TABLE monster_entities ADD COLUMN class_type TEXT NOT NULL DEFAULT ''")
        if "race" not in columns:
            c.execute("ALTER TABLE monster_entities ADD COLUMN race TEXT NOT NULL DEFAULT ''")
        if "races" not in columns:
            c.execute("ALTER TABLE monster_entities ADD COLUMN races TEXT NOT NULL DEFAULT '[]'")

    def _migrate_dungeon_modules_table(self):
        c = self.conn.cursor()
        c.execute("PRAGMA table_info(dungeon_modules)")
        columns = {row[1] for row in c.fetchall()}
        if "is_edge" not in columns:
            c.execute("ALTER TABLE dungeon_modules ADD COLUMN is_edge INTEGER NOT NULL DEFAULT 0")
        if "is_corner" not in columns:
            c.execute("ALTER TABLE dungeon_modules ADD COLUMN is_corner INTEGER NOT NULL DEFAULT 0")
        if "is_rare" not in columns:
            c.execute("ALTER TABLE dungeon_modules ADD COLUMN is_rare INTEGER NOT NULL DEFAULT 0")
        if "spawn_rate" not in columns:
            c.execute("ALTER TABLE dungeon_modules ADD COLUMN spawn_rate REAL NOT NULL DEFAULT 0")

    def _migrate_explore_targets_table(self):
        c = self.conn.cursor()
        c.execute("PRAGMA table_info(explore_targets)")
        columns = [row[1] for row in c.fetchall()]
        for column in (
            "module_translation_key",
            "quest_translation_key",
            "npc_translation_key",
        ):
            if column not in columns:
                c.execute(f"ALTER TABLE explore_targets ADD COLUMN {column} TEXT NOT NULL DEFAULT ''")
