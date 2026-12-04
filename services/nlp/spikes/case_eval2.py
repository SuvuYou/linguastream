import random, sys, json
from collections import Counter
import spacy
from spacy.tokens import Doc
sys.path.insert(0, __import__("os").path.dirname(__file__))
from case_eval import read_conllu, feats

DAT = {"mit", "nach", "bei", "seit", "von", "zu", "aus", "gegenüber", "ab", "außer", "zum", "zur", "vom", "beim"}
ACC = {"durch", "für", "gegen", "ohne", "um", "bis", "entlang"}
GEN = {"wegen", "während", "trotz", "statt", "anstatt", "innerhalb", "außerhalb"}
TWO = {"an", "auf", "in", "über", "unter", "vor", "hinter", "neben", "zwischen", "am", "im", "ins", "ans", "aufs"}

def fixed(word):
    w = word.lower()
    return "Dat" if w in DAT else "Acc" if w in ACC else "Gen" if w in GEN else None

def run(model, sents):
    nlp = spacy.load(model)
    c = Counter()
    by = Counter()
    for sent in sents:
        doc = Doc(nlp.vocab, words=[t["form"] for t in sent], spaces=[t["space"] for t in sent])
        for _, proc in nlp.pipeline:
            doc = proc(doc)
        for g, p in zip(sent, doc):
            gc = g["feats"].get("Case")
            if not gc or g["upos"] not in ("NOUN", "PROPN", "PRON"): continue
            pc = feats(p).get("Case")
            preps = [s["form"] for s in sent if s["head"] == g["i"] and s["upos"] == "ADP"]
            rule = fixed(preps[0]) if preps else None
            final = rule or pc
            dets = [doc[s["i"]] for s in sent if s["head"] == g["i"] and s["upos"] in ("DET", "ADJ") and feats(doc[s["i"]]).get("Case")]
            agree = all(feats(d).get("Case") == pc for d in dets)
            shown = final is not None and (rule is not None or agree)
            c["n"] += 1
            c["raw_ok"] += pc == gc
            c["rule_ok"] += final == gc
            c["shown"] += shown
            c["shown_ok"] += shown and final == gc
            if shown:
                by[(final, "n")] += 1
                by[(final, "ok")] += final == gc
            if preps:
                kind = "fixed" if rule else "two-way" if preps[0].lower() in TWO else "other"
                c[kind] += 1
                c[kind + "_ok"] += final == gc
    p = lambda a, b: round(100 * c[a] / c[b], 1)
    return {
        "model": model,
        "head_case_parser": p("raw_ok", "n"),
        "head_case_with_preposition_rule": p("rule_ok", "n"),
        "chips_shown": p("shown", "n"),
        "chip_precision": p("shown_ok", "shown"),
        "pp_fixed_case": p("fixed_ok", "fixed"),
        "pp_two_way": p("two-way_ok", "two-way"),
        "precision_by_shown_case": {k: round(100 * by[(k, "ok")] / by[(k, "n")], 1) for k in ("Nom", "Acc", "Dat", "Gen") if by[(k, "n")]},
        "n": c["n"],
    }

if __name__ == "__main__":
    sents = list(read_conllu(sys.argv[1]))
    random.Random(7).shuffle(sents)
    for m in sys.argv[3:]:
        print(json.dumps(run(m, sents[: int(sys.argv[2])])))
