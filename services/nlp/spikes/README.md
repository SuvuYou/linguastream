# Grammar case spike (change 084)

Measures how often spaCy's German models get the grammatical case of a phrase right. Results: `docs/research/grammar-case-spike/results.md`.

```bash
pip install spacy
pip install https://github.com/explosion/spacy-models/releases/download/de_core_news_sm-3.8.0/de_core_news_sm-3.8.0-py3-none-any.whl
git clone --depth 1 https://github.com/UniversalDependencies/UD_German-HDT.git
git clone --depth 1 https://github.com/UniversalDependencies/UD_German-GSD.git
cd services/nlp/spikes
python case_eval.py  ../../../UD_German-HDT/de_hdt-ud-test.conllu 1500 de_core_news_sm de_core_news_md de_core_news_lg
python case_eval2.py ../../../UD_German-HDT/de_hdt-ud-test.conllu 1500 de_core_news_sm
python case_tiers.py ../../../UD_German-HDT/de_hdt-ud-test.conllu 1500
```

The gold tokens are fed to spaCy as they are (no tokenisation differences); only spaCy's morphology is compared with the treebank's, on the treebank's phrase structure. Sentences are shuffled with seed 7.
