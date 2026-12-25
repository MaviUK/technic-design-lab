"""Test with generated dummy renders and OBJ, never claim these are LeoCAD outputs."""
import tempfile
import unittest
from pathlib import Path
from PIL import Image, ImageDraw
from importlib import import_module
V = import_module("verify-cad-artifacts")


class Tests(unittest.TestCase):
    def test_png(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)/"test.png"
            im = Image.new("RGBA", (800,600))
            im.save(p)
            with self.assertRaisesRegex(ValueError, "Blank"):
                V.png_evidence(p)
            ImageDraw.Draw(im).rectangle((100,100,300,300),fill=(20,40,80,255))
            im.save(p)
            e = V.png_evidence(p)
            self.assertEqual(e["bounds"], [100,100,301,301])
            self.assertTrue(e["transparentBackdrop"])
            ImageDraw.Draw(im).rectangle((0,0,100,100),fill=(20,40,80,255))
            # Clear clipped bottom region with transparent corners still intact.
            im = Image.new("RGBA",(800,600))
            ImageDraw.Draw(im).rectangle((0,50,100,200),fill=(20,40,80,255))
            im.save(p)
            with self.assertRaisesRegex(ValueError, "clipped"):
                V.png_evidence(p)
            im = Image.new("RGB",(800,600))
            draw=ImageDraw.Draw(im)
            for y in range(600):
                draw.line((0,y,799,y),fill=(y//4,y//4,y//4))
            im.save(p)
            with self.assertRaisesRegex(ValueError, "Blank"):
                V.png_evidence(p)
            draw.rectangle((100,100,300,300),fill=(255,20,20))
            im.save(p)
            self.assertEqual(V.png_evidence(p)["bounds"], [100,100,301,301])
            p.write_bytes(p.read_bytes()[:35])
            with self.assertRaises(Exception):
                V.png_evidence(p)

    def test_geometry(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"model.obj"
            obj="v 0 0 0\nv 10 0 0\nv 0 20 4\nv 40 0 0\nv 50 0 0\nv 40 20 4\ng Piece000\nf 1//1 2//2 3//3\ng Piece001\nf 4 5 6\n"
            p.write_text(obj)
            groups=V.obj_groups(p)
            expected=[{"id":"A","modelId":"a","box":[40,0,0,50,20,4]},{"id":"B","modelId":"b","box":[0,0,0,10,20,4]}]
            self.assertEqual(V.compare_geometry(expected,groups)["matchedPieces"],2)
            self.assertEqual(V.compare_geometry(expected,groups)["maxBoundsErrorLdu"],0)
            with self.assertRaisesRegex(ValueError,"count"):
                V.compare_geometry(expected,groups[:1])
            with self.assertRaisesRegex(ValueError,"one-to-one"):
                V.compare_geometry([expected[0],expected[0]],groups)
            p.write_text(obj+"g Piece002\n")
            with self.assertRaisesRegex(ValueError,"Empty"):
                V.obj_groups(p)
            p.write_text(obj.replace("4 5 6","4 5 99"))
            with self.assertRaisesRegex(ValueError,"index"):
                V.obj_groups(p)

if __name__=="__main__":
    unittest.main()
