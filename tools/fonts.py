"""Cut the typefaces down to the letters the island uses.

usage: fonts.py SOURCE_DIR OUT_DIR
Gentium's licence reserves its name for unmodified files, so the cut version is
renamed. See assets/OFL-Gentium.txt.
"""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

src, out = Path(sys.argv[1]), Path(sys.argv[2])
ascii_ = "".join(map(chr, range(0x20, 0x7F)))
punct = "\u00a0“”‘’–—…⟨⟩·×→←°½é ê ç ñ ü ö ä å â à è ò ï ë ã õ ĩ ũ ẽ û î ô ʻ ʾ ȳ ǫ ý ī"
roman = "āēīōūǖȫǟḕṑãẽĩõũḥüöäëèòïåĀĒĪŌŪǕȪǞḔṐÃẼĨÕŨḤÜÖÄËÈÒÏÅ" + "\u0304\u0303\u0300\u0308"
ipa = "pbmɸβfvθðtdnszlɬrʃʒcɟçʝɲʎjkɡgxɣŋwqχʁʔhiyɨueøəoɛœɔæaɑːˈʰʷʼ\u0303\u0361"
jobs = [
    ("GentiumPlus-Regular.ttf", "serif.woff2", "Isogloss Serif", ascii_ + punct + roman + ipa),
    ("GentiumPlus-Italic.ttf", "serif-italic.woff2", "Isogloss Serif", ascii_ + punct + roman + ipa),
    ("GentiumPlus-Bold.ttf", "serif-bold.woff2", "Isogloss Serif", ascii_ + punct + roman + ipa),
    ("AlegreyaSans-Regular.ttf", "sans.woff2", None, ascii_ + punct + roman),
    ("AlegreyaSans-Bold.ttf", "sans-bold.woff2", None, ascii_ + punct + roman),
]
for name, dest, rename, text in jobs:
    font = TTFont(src / name)
    opt = subset.Options()
    opt.layout_features = ["ccmp", "mark", "mkmk", "kern", "liga", "locl", "lnum", "tnum"]
    opt.flavor = "woff2"; opt.hinting = False; opt.name_IDs = [0, 1, 2, 4, 6, 13, 14]; opt.drop_tables += ["Silf", "Glat", "Gloc", "Feat", "Sill"]
    s = subset.Subsetter(opt); s.populate(text=text); s.subset(font)
    if rename:
        for rec in font["name"].names:
            if rec.nameID in (1, 4, 6):
                rec.string = rename.replace(" ", "") if rec.nameID == 6 else rename
    subset.save_font(font, str(out / dest), opt)
    print(dest, (out / dest).stat().st_size)
