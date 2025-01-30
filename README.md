# KYC name matching: ID document vs form (runs in your browser)

Score how well the name on an ID matches the name on the form, without failing people for an accent or a missing middle name.

Every eKYC flow compares a typed name with the one read from the document, and a strict equality check rejects too many honest people: José vs Jose, 'Smith Robert' vs 'Robert Smith', 'John A. Smith' vs 'John Adam Smith'. This gives a score between 0 and 1 and a three-way verdict, so clear matches pass and the borderline ones go to a person.

## Quick start

Open `index.html` through any static server. ES modules do not load from `file://`, so from the repository folder:

```bash
cd name-match-score-online
python -m http.server 8000
# then open http://localhost:8000
```

Everything runs in the browser and nothing is uploaded. To host it, publish the repo with GitHub Pages (Settings, Pages, deploy from the main branch).

## Example

The logic lives in `src/core.js` and has no DOM dependency, so you can import it into your own page or bundler too:

```js
import { matchNames } from "./src/core.js";

const result = matchNames("John A. Smith", "Smith, John Adam");
console.log(result);
```

## Details

- Normalises both names: strips accents, lower-cases, drops punctuation and titles such as Mr, Mrs and Dr.
- Scores the whole names with Jaro-Winkler after sorting the words, which makes word order irrelevant.
- Also scores word by word: each word of the shorter name is matched against the best word of the longer one, a lone initial counts as 0.9, and a small penalty applies for every word that is missing.
- The result is the better of the two scores. 0.92 and up is a match, 0.80 to 0.92 goes to review, anything lower is a mismatch.

## What it does not do

- Names written in non-Latin scripts are not transliterated, so compare them after transliterating.
- The thresholds are starting points. Measure them on your own data before relying on them.
- It does not know about nicknames (Bill vs William) or name changes.

## Tests

There are no test dependencies. Run `node --test`; the cases are data in `test/cases.json`, so adding one is a few lines of JSON.

## Production use

Names read from a document are only as good as the reader. FaceOnLive's ID document recognition SDK extracts them from the ID image, and its face recognition SDK checks the person against the photo.

[FaceOnLive](https://faceonlive.com) · [GitHub](https://github.com/FaceOnLive)

## License

MIT, see [LICENSE](LICENSE).
