import hashlib
import importlib.util
import pathlib
import tempfile
import unittest
import zipfile

spec = importlib.util.spec_from_file_location("discover", pathlib.Path(__file__).with_name("discover-cad-palette.py"))
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)


class Discovery(unittest.TestCase):
    def test_pinned_balanced_withheld(self):
        with tempfile.TemporaryDirectory() as t:
            p = pathlib.Path(t) / "fixture.zip"
            def part(z, i, name, kind="Part", license="CC BY 4.0"):
                z.writestr("ldraw/parts/" + i + ".dat", "0 " + name + "\n0 !LDRAW_ORG " + kind + "\n0 !LICENSE " + license + "\n")
            with zipfile.ZipFile(p, "w") as z:
                for i in range(8):
                    part(z, str(100+i), "Technic Panel 3 x 5 " + str(i))
                part(z, "201", "Technic Panel Fairing 7 x 3")
                part(z, "202", "Technic Panel Curved 7 x 2")
                part(z, "203", "Technic Panel Tapered 3 x 5")
                part(z, "204", "Technic Panel 11 x 7")
                part(z, "205", "Technic Panel with Pattern")
                part(z, "206", "Technic Panel Curved", "Shortcut")
                part(z, "207", "Technic Panel Curved", license="restricted")
                part(z, "208", "Plate Curved")
            pin = {"release": "fixture", "archive_sha256": hashlib.sha256(p.read_bytes()).hexdigest()}
            mapped = {"release": "fixture", "models": ["100"]}
            a = m.discover(p, pin, mapped, 5)
            b = m.discover(p, pin, mapped, 5)
            self.assertEqual(a, b)
            self.assertEqual(a["candidateCount"], 11)
            self.assertEqual([v["category"] for v in a["candidates"]], list(m.CATEGORIES))
            self.assertEqual(a["automaticMapping"], False)
            self.assertTrue(all(v["status"] == "source-candidate-unmapped" and not v["physicalFitCertified"] for v in a["candidates"]))
            self.assertRaises(ValueError, m.discover, p, {**pin, "archive_sha256": "wrong"}, mapped)


if __name__ == "__main__":
    unittest.main()
