import random, sys, json
from collections import Counter, defaultdict
import spacy
from spacy.tokens import Doc

def read_conllu(path):
    sent = []
    for line in open(path, encoding="utf8"):
        line = line.rstrip("\n")
        if not line:
            if sent: yield sent
            sent = []
            continue
        if line.startswith("#"): continue
        cols = line.split("\t")
        if "-" in cols[0] or "." in cols[0]: continue
        feats = dict(f.split("=", 1) for f in cols[5].split("|")) if cols[5] != "_" else {}
        sent.append(dict(i=int(cols[0]) - 1, form=cols[1], upos=cols[3], feats=feats, head=int(cols[6]) - 1, dep=cols[7], space="SpaceAfter=No" not in cols[9]))
    if sent: yield sent

def feats(token):
    return token.morph.to_dict()

NOMINAL = {"NOUN", "PROPN", "PRON"}

def evaluate(model, sents):
    nlp = spacy.load(model)
    c = Counter()
    conf = defaultdict(Counter)
    for sent in sents:
        doc = Doc(nlp.vocab, words=[t["form"] for t in sent], spaces=[t["space"] for t in sent])
        for _, proc in nlp.pipeline:
            doc = proc(doc)
        for g, p in zip(sent, doc):
            gc = g["feats"].get("Case")
            if not gc: continue
            pc = feats(p).get("Case")
            c["tok"] += 1
            c["tok_ok"] += pc == gc
            if g["upos"] in NOMINAL:
                c["head"] += 1
                c["head_ok"] += pc == gc
                conf[gc][pc or "-"] += 1
                in_pp = any(s["head"] == g["i"] and s["upos"] == "ADP" for s in sent)
                c["pp"] += in_pp
                c["pp_ok"] += in_pp and pc == gc
                dets = [doc[s["i"]] for s in sent if s["head"] == g["i"] and s["upos"] in ("DET", "ADJ") and feats(doc[s["i"]]).get("Case")]
                if dets and g["upos"] != "PRON":
                    agree = all(feats(d).get("Case") == pc for d in dets) and pc is not None
                    c["np"] += 1
                    c["np_shown"] += agree
                    c["np_shown_ok"] += agree and pc == gc
        for g, p in zip(sent, doc):
            if g["feats"].get("VerbForm") == "Fin" and "Person" in g["feats"]:
                c["fin"] += 1
                pf = feats(p)
                c["fin_ok"] += pf.get("Person") == g["feats"]["Person"] and pf.get("Number") == g["feats"].get("Number")
    pct = lambda a, b: round(100 * c[a] / c[b], 1) if c[b] else None
    return {
        "model": model,
        "case_all_tokens": pct("tok_ok", "tok"),
        "case_nominal_heads": pct("head_ok", "head"),
        "case_in_pp": pct("pp_ok", "pp"),
        "np_coverage_when_article_agrees": pct("np_shown", "np"),
        "np_precision_when_article_agrees": pct("np_shown_ok", "np_shown"),
        "finite_verb_person_number": pct("fin_ok", "fin"),
        "n_heads": c["head"], "n_np": c["np"], "n_fin": c["fin"],
        "confusion": {g: dict(v.most_common()) for g, v in conf.items()},
    }

if __name__ == "__main__":
    path, n = sys.argv[1], int(sys.argv[2])
    sents = list(read_conllu(path))
    random.Random(7).shuffle(sents)
    sents = sents[:n]
    for model in sys.argv[3:]:
        print(json.dumps(evaluate(model, sents), ensure_ascii=False))
