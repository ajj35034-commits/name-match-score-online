// Fuzzy name matching for KYC: ID document name vs the name typed in a form.
const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr", "prof", "sir", "mx"]);

export function normalizeName(name) {
  const text = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
  return text.replace(/[^a-z0-9]+/g, " ").split(" ").filter((t) => t && !TITLES.has(t));
}

export function jaroWinkler(a, b) {
  if (a === b) return 1.0;
  const la = a.length;
  const lb = b.length;
  if (la === 0 || lb === 0) return 0.0;
  const dist = Math.max(Math.floor(Math.max(la, lb) / 2) - 1, 0);
  const am = new Array(la).fill(false);
  const bm = new Array(lb).fill(false);
  let matches = 0;
  for (let i = 0; i < la; i++) {
    for (let j = Math.max(0, i - dist); j < Math.min(lb, i + dist + 1); j++) {
      if (!bm[j] && a[i] === b[j]) {
        am[i] = bm[j] = true;
        matches++;
        break;
      }
    }
  }
  if (matches === 0) return 0.0;
  let k = 0;
  let trans = 0;
  for (let i = 0; i < la; i++) {
    if (am[i]) {
      while (!bm[k]) k++;
      if (a[i] !== b[k]) trans++;
      k++;
    }
  }
  const t = Math.floor(trans / 2);
  const jaro = (matches / la + matches / lb + (matches - t) / matches) / 3;
  if (jaro <= 0.7) return jaro;
  let prefix = 0;
  while (prefix < Math.min(4, la, lb) && a[prefix] === b[prefix]) prefix++;
  return jaro + prefix * 0.1 * (1 - jaro);
}

function tokenScore(t, u) {
  if (t === u) return 1.0;
  if ((t.length === 1 || u.length === 1) && t[0] === u[0]) return 0.9;
  return jaroWinkler(t, u);
}

export function matchNames(a, b) {
  const ta = normalizeName(a);
  const tb = normalizeName(b);
  if (!ta.length || !tb.length) return { score: 0.0, verdict: "mismatch", normalized: [ta.join(" "), tb.join(" ")] };
  const sortedScore = jaroWinkler([...ta].sort().join(" "), [...tb].sort().join(" "));
  const [short, long] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
  const total = short.reduce((acc, t) => acc + Math.max(...long.map((u) => tokenScore(t, u))), 0) / short.length;
  const penalty = Math.min(0.1, 0.02 * (long.length - short.length));
  const score = Math.round(Math.max(sortedScore, total - penalty) * 10000) / 10000;
  const verdict = score >= 0.92 ? "match" : score >= 0.8 ? "review" : "mismatch";
  return { score, verdict, normalized: [ta.join(" "), tb.join(" ")] };
}
