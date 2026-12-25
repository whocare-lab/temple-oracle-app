// Discard the incomplete bucket at the upper end of the uint32 range.
export function draw(lots, fill = a => crypto.getRandomValues(a)) {
  if (!lots.length) throw Error('籤筒是空的')
  const limit = 2**32 - (2**32 % lots.length)
  const word = new Uint32Array(1)
  do { fill(word) } while (word[0] >= limit)
  return lots[word[0] % lots.length]
}
