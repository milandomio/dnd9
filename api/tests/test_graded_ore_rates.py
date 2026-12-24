import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from graded_ore_rates import ore_item_chances  # noqa: E402


class GradedOreRateTests(unittest.TestCase):
    def test_splits_rarity_chance_by_item_weight(self):
        def ore(name, weight=1):
            return {
                "ItemId": {"AssetPathName": f"/Game/Id_Item_{name}.Id_Item_{name}"},
                "DropRarity": "EDCItemRarity::Rare",
                "Weight": weight,
            }

        cobalt = ore("CobaltOres_4001")
        graphite = ore("GraphiteOres_4001")
        self.assertEqual(ore_item_chances([cobalt, graphite], {"DropChance": 100, "Rare": 29})["CobaltOres_4001"], 14.5)
        graphite["Weight"] = 3
        self.assertEqual(ore_item_chances([cobalt, graphite], {"DropChance": 50, "Rare": 20})["CobaltOres_4001"], 2.5)
