"""Single-draw chances from the test server's map-specific ore pools."""

from collections import defaultdict
from decimal import Decimal

RARITIES = ("Poor", "Common", "Uncommon", "Rare", "Epic", "Legend", "Unique", "Artifact")
ORE_POOL_GROUPS = {
    "goblincave": "GoblinCave",
    "firedeep": "FireDeep",
    "icecavern": "IceCavern",
    "iceabyss": "IceAbyss",
    "ruins": "Ruins",
    "crypt": "Crypt",
    "inferno": "Inferno",
    "shipgraveyard": "ShipGraveyard",
}


def ore_item_chances(items: list[dict], rate: dict) -> dict[str, float]:
    """Apply DropChance, then rarity chance, then the item's share of rarity weight."""
    by_rarity: dict[str, list[tuple[str, int]]] = defaultdict(list)
    for row in items:
        path = row.get("ItemId", {}).get("AssetPathName", "")
        name = path.rsplit(".", 1)[-1].rsplit("/", 1)[-1].removeprefix("Id_Item_")
        rarity = row.get("DropRarity", "").split("::")[-1]
        weight = row.get("Weight", 1)
        if name and rarity in RARITIES and weight > 0 and row.get("ItemCount", 1) > 0:
            by_rarity[rarity].append((name, weight))

    chances: dict[str, Decimal] = defaultdict(Decimal)
    drop_chance = Decimal(str(rate.get("DropChance", 0))) / 100
    for rarity, candidates in by_rarity.items():
        rarity_chance = Decimal(str(rate.get(rarity, 0)))
        total = sum(weight for _, weight in candidates)
        for name, weight in candidates:
            chances[name] += drop_chance * rarity_chance * weight / total
    return {name: float(chance) for name, chance in chances.items()}
