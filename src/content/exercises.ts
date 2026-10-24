import type { CodeExercise } from './types'

/**
 * Real JavaScript, run in a sandboxed Worker. These are the only exercises that
 * execute learner code, so the rest of the game can never be slowed down by a
 * runaway loop.
 */
export const EXERCISES: CodeExercise[] = [
  {
    id: 'seq-ex',
    conceptId: 'sequence',
    title: 'Parcel label',
    brief:
      'Write a function that builds a parcel label. String pieces are joined left to right, so the order you write them is the order they appear.',
    starter: "function label(name) {\n  // return 'Parcel for ' followed by the name\n}\n",
    hints: [
      'Use + to join strings.',
      "The result starts with 'Parcel for ' and then the name.",
      "Check the space after 'for'.",
    ],
    tests: [
      { label: "label('Byte') returns 'Parcel for Byte'", code: "if (label('Byte') !== 'Parcel for Byte') throw new Error('got ' + label('Byte'))" },
      { label: "label('Pip') returns 'Parcel for Pip'", code: "if (label('Pip') !== 'Parcel for Pip') throw new Error('got ' + label('Pip'))" },
      { label: 'An empty name still returns the prefix', code: "if (label('') !== 'Parcel for ') throw new Error('got ' + label(''))" },
    ],
    solution: "function label(name) {\n  return 'Parcel for ' + name\n}\n",
  },
  {
    id: 'loop-ex',
    conceptId: 'loops',
    title: 'Repeat without repeating',
    brief:
      'Write a function that returns a piece of text repeated a number of times, using a loop instead of typing it out.',
    starter:
      "function repeat(text, times) {\n  let out = ''\n  // add text to out, times times\n  return out\n}\n",
    hints: [
      'A for loop that counts up to times is a good fit.',
      'out = out + text adds one copy each pass.',
      'If times is 0 the loop should not run at all.',
    ],
    tests: [
      { label: "repeat('ha', 3) returns 'hahaha'", code: "if (repeat('ha', 3) !== 'hahaha') throw new Error('got ' + repeat('ha', 3))" },
      { label: "repeat('x', 0) returns ''", code: "if (repeat('x', 0) !== '') throw new Error('got ' + repeat('x', 0))" },
      { label: "repeat('ab', 1) returns 'ab'", code: "if (repeat('ab', 1) !== 'ab') throw new Error('got ' + repeat('ab', 1))" },
    ],
    solution:
      "function repeat(text, times) {\n  let out = ''\n  for (let i = 0; i < times; i++) {\n    out = out + text\n  }\n  return out\n}\n",
  },
  {
    id: 'cond-ex',
    conceptId: 'conditions',
    title: 'Traffic light',
    brief:
      'Write a function that sorts a number into a category. Use conditions to choose exactly one answer.',
    starter:
      "function sign(n) {\n  // return 'positive', 'zero' or 'negative'\n}\n",
    hints: [
      'Start with the zero case, it is the easiest to forget.',
      'if, else if and else pick exactly one branch.',
      'Order your checks so only one can be true.',
    ],
    tests: [
      { label: "sign(5) returns 'positive'", code: "if (sign(5) !== 'positive') throw new Error('got ' + sign(5))" },
      { label: "sign(0) returns 'zero'", code: "if (sign(0) !== 'zero') throw new Error('got ' + sign(0))" },
      { label: "sign(-2) returns 'negative'", code: "if (sign(-2) !== 'negative') throw new Error('got ' + sign(-2))" },
    ],
    solution:
      "function sign(n) {\n  if (n > 0) return 'positive'\n  if (n < 0) return 'negative'\n  return 'zero'\n}\n",
  },
  {
    id: 'var-ex',
    conceptId: 'variables',
    title: 'Delivery cost',
    brief:
      'The price per crate is 3 coins. Write a function that stores that number in a variable, then uses it to work out a total.',
    starter: 'function cost(crates) {\n  // store the price, then return crates * price\n}\n',
    hints: [
      'const perCrate = 3',
      'Return the value, do not print it.',
      'Zero crates should cost nothing.',
    ],
    tests: [
      { label: 'cost(4) returns 12', code: 'if (cost(4) !== 12) throw new Error(\'got \' + cost(4))' },
      { label: 'cost(0) returns 0', code: 'if (cost(0) !== 0) throw new Error(\'got \' + cost(0))' },
      { label: 'cost(2) returns 6', code: 'if (cost(2) !== 6) throw new Error(\'got \' + cost(2))' },
    ],
    solution: 'function cost(crates) {\n  const perCrate = 3\n  return crates * perCrate\n}\n',
  },
  {
    id: 'fn-ex',
    conceptId: 'functions',
    title: 'Box workshop',
    brief:
      'Write two functions where one calls the other. A box volume is the box area multiplied by its depth.',
    starter:
      'function boxArea(w, h) {\n  // return the area\n}\n\nfunction boxVolume(w, h, d) {\n  // call boxArea, then multiply by d\n}\n',
    hints: [
      'Area is width times height.',
      'boxVolume can call boxArea(w, h) instead of repeating the multiply.',
      'Return numbers, not strings.',
    ],
    tests: [
      { label: 'boxArea(2, 3) returns 6', code: 'if (boxArea(2, 3) !== 6) throw new Error(\'got \' + boxArea(2, 3))' },
      { label: 'boxVolume(2, 3, 4) returns 24', code: 'if (boxVolume(2, 3, 4) !== 24) throw new Error(\'got \' + boxVolume(2, 3, 4))' },
      { label: 'boxVolume(1, 1, 1) returns 1', code: 'if (boxVolume(1, 1, 1) !== 1) throw new Error(\'got \' + boxVolume(1, 1, 1))' },
    ],
    solution:
      'function boxArea(w, h) {\n  return w * h\n}\n\nfunction boxVolume(w, h, d) {\n  return boxArea(w, h) * d\n}\n',
  },
]
