/** plural(1, 'thing') -> "1 thing", plural(3, 'thing') -> "3 things" */
export function plural(count, word, pluralWord = `${word}s`) {
  return `${count} ${count === 1 ? word : pluralWord}`;
}
