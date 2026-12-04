import random, sys, json
from collections import Counter
import spacy
from spacy.tokens import Doc
sys.path.insert(0, __import__("os").path.dirname(__file__))
from case_eval import read_conllu, feats
from case_eval2 import fixed

FORM = {
    "dem": "Dat", "einem": "Dat", "keinem": "Dat", "meinem": "Dat", "deinem": "Dat", "seinem": "Dat", "ihrem": "Dat", "unserem": "Dat", "eurem": "Dat", "diesem": "Dat", "jedem": "Dat", "welchem": "Dat",
    "des": "Gen", "eines": "Gen", "keines": "Gen", "meines": "Gen", "deines": "Gen", "seines": "Gen", "ihres": "Gen", "unseres": "Gen", "dieses": None,
    "einen": "Acc", "keinen": "Acc", "meinen": None, "ihn": "Acc", "mich": "Acc", "dich": "Acc",
    "mir": "Dat", "dir": "Dat", "ihm": "Dat", "ihnen": "Dat", "Ihnen": "Dat",
    "ich": "Nom", "du": "Nom", "er": "Nom", "wir": "Nom", "ihr": None,
}

def run(model, sents):
    nlp = spacy.load(model)
    c = Counter()
    for sent in sents:
        doc = Doc(nlp.vocab, words=[t["form"] for t in sent], spaces=[t["space"] for t in sent])
        for _, proc in nlp.pipeline:
            doc = proc(doc)
        for g, p in zip(sent, doc):
            gc = g["feats"].get("Case")
            if not gc or g["upos"] not in ("NOUN", "PROPN", "PRON"): continue
            pc = feats(p).get("Case")
            kids = [s for s in sent if s["head"] == g["i"]]
            preps = [s["form"] for s in kids if s["upos"] == "ADP"]
            rule = fixed(preps[0]) if preps else None
            forms = [FORM.get(s["form"]) for s in kids if s["upos"] == "DET"] + ([FORM.get(g["form"])] if g["upos"] == "PRON" else [])
            form = next((f for f in forms if f), None)
            sure = rule or form
            c["n"] += 1
            if sure:
                c["sure"] += 1
                c["sure_ok"] += sure == gc
                c["sure_parser_agrees"] += pc == sure
            else:
                c["rest"] += 1
                c["rest_ok"] += pc == gc
    p = lambda a, b: round(100 * c[a] / c[b], 1)
    return {"tier1_coverage": p("sure", "n"), "tier1_precision": p("sure_ok", "sure"), "tier2_parser_only_precision": p("rest_ok", "rest"), "parser_agrees_with_tier1": p("sure_parser_agrees", "sure"), "n": c["n"]}

if __name__ == "__main__":
    sents = list(read_conllu(sys.argv[1]))
    random.Random(7).shuffle(sents)
    print(json.dumps(run("de_core_news_sm", sents[: int(sys.argv[2])])))
