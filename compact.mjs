export function compact(history) {
  const terms = Object.values(history);
  const months = Object.values(terms[0])[0].map(([m]) => m);
  for (const markets of terms)
    for (const [geo, list] of Object.entries(markets)) {
      if (
        list.length !== months.length ||
        list.some(([m], i) => m !== months[i])
      )
        throw Error("Mismatched date series");
      markets[geo] = list.map(([, n]) => n);
    }
  return { months, terms: history };
}
