/** A copy of the list in a random order. */
export const shuffled = list => list
    .map(item => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
