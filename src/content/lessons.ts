import type { Lesson } from './types'

/**
 * Lesson cards teach one idea per card and always end with a single check, so a
 * lesson is a 3 minute read plus one decision. The code blocks show the same
 * program the chips build, which is the bridge to real JavaScript.
 */
export const LESSONS: Lesson[] = [
  {
    conceptId: 'sequence',
    title: 'Commands run in order',
    intro: 'Byte the robot does exactly what you say, in exactly the order you say it.',
    cards: [
      {
        title: 'One command at a time',
        body: 'A program is a list. Byte runs the first command, then the second, then the third. Nothing happens that you did not ask for.',
        code: 'forward()\nforward()\ncollect()',
      },
      {
        title: 'Forward depends on facing',
        body: 'Forward moves one square in the direction Byte is facing. Turning does not move Byte, it only changes what forward will mean next.',
        code: 'forward()   // one square east\nturnLeft() // now facing north\nforward()  // one square north',
      },
      {
        title: 'Order changes the result',
        body: 'Collecting before you arrive picks up nothing. Swapping two commands can change the whole outcome, which is why programmers read their programs from the top.',
        code: 'collect()  // nothing here yet\nforward()\ncollect()  // got it',
      },
    ],
    check: {
      id: 'check-sequence',
      conceptId: 'sequence',
      kind: 'choice',
      variant: 'predict',
      prompt: 'Byte starts facing east. Which way is Byte facing after this program?',
      code: 'forward()\nturnLeft()\nforward()',
      choices: ['North', 'East', 'South', 'West'],
      answer: 0,
      explain:
        'turnLeft turns 90 degrees anticlockwise. Facing east, a left turn leaves Byte facing north, and forward then moves north.',
      hint: 'Trace it one line at a time. Only the turn changes the direction.',
    },
  },
  {
    conceptId: 'loops',
    title: 'Say it once, run it many times',
    intro: 'A loop repeats a block of commands instead of you copying them.',
    cards: [
      {
        title: 'Copying is a warning sign',
        body: 'If you write the same command eight times, you are describing a pattern with no pattern. A loop says the pattern once and tells Byte how many times to run it.',
        code: 'forward()\nforward()\nforward()\nforward()\n\n// becomes\nrepeat(4) { forward() }',
      },
      {
        title: 'The body runs n times',
        body: 'Everything inside the braces is the loop body. repeat(3) runs the whole body three times, so a body of two commands runs six commands in total.',
        code: 'repeat(3) {\n  forward()\n  collect()\n}\n// forward and collect run 3 times each',
      },
      {
        title: 'Loops make change cheap',
        body: 'If the corridor gets longer, you change one number instead of adding six lines. Shorter programs are also easier to read, which is why the third star rewards a low command count.',
        code: 'let steps = 4      // change here\nrepeat(steps) {\n  forward()\n}',
      },
    ],
    check: {
      id: 'check-loops',
      conceptId: 'loops',
      kind: 'choice',
      variant: 'predict',
      prompt: 'How many times does forward run in total?',
      code: 'repeat(3) {\n  forward()\n  turnLeft()\n  forward()\n}',
      choices: ['3', '6', '2', '9'],
      answer: 1,
      explain:
        'The body contains two commands and runs three times, so forward runs twice per pass: six times in total.',
      hint: 'Count the commands inside the braces first, then multiply by the repeat count.',
    },
  },
  {
    conceptId: 'conditions',
    title: 'Programs that look first',
    intro: 'A condition lets the program choose a path based on what Byte can sense.',
    cards: [
      {
        title: 'If, then',
        body: 'Byte can feel a wall ahead, a battery under its feet, or a gate in front of it. An if runs its body only when that feeling is true.',
        code: 'if (wallAhead) {\n  turnRight()\n}',
      },
      {
        title: 'If, else',
        body: 'When you want both outcomes handled, add else. Exactly one of the two bodies runs, never both.',
        code: 'if (batteryHere) {\n  collect()\n} else {\n  forward()\n}',
      },
      {
        title: 'While keeps asking',
        body: 'A while repeats its body for as long as the feeling stays true. It checks again after every pass, and stops the moment the answer is no.',
        code: 'while (pathClear) {\n  forward()\n}',
      },
    ],
    check: {
      id: 'check-conditions',
      conceptId: 'conditions',
      kind: 'choice',
      variant: 'prose',
      prompt: 'Byte has a wall directly ahead. What happens?',
      code: 'if (wallAhead) {\n  turnLeft()\n} else {\n  forward()\n}',
      choices: [
        'Byte turns left and does not move',
        'Byte moves forward into the wall',
        'Byte turns left and then moves forward',
        'Nothing happens at all',
      ],
      answer: 0,
      explain:
        'The condition is true, so the if body runs and the else body is skipped. Turning does not move Byte.',
      hint: 'Only one branch of an if/else ever runs.',
    },
  },
  {
    conceptId: 'variables',
    title: 'A labelled box for a value',
    intro: 'A variable stores a value under a name so you can use it later, or change it.',
    cards: [
      {
        title: 'Store, then use',
        body: 'A variable is a labelled box. You put a value in once, then use the name wherever you need that value.',
        code: 'let steps = 4\nrepeat(steps) {\n  forward()\n}',
      },
      {
        title: 'The same name, many places',
        body: 'Two legs of a journey can use the same variable to mean different distances at different times. Reusing the name is what makes the program short and readable.',
        code: 'let steps = 5\nrepeat(steps) { forward() }\nturnLeft()\nsteps = 4\nrepeat(steps) { forward() }',
      },
      {
        title: 'Values can change',
        body: 'Changing a variable is reading its old value, doing something to it, and putting the result back. That is how a program counts things.',
        code: 'let steps = 3\nsteps = steps + 2\n// steps is now 5',
      },
    ],
    check: {
      id: 'check-variables',
      conceptId: 'variables',
      kind: 'choice',
      variant: 'predict',
      prompt: 'How many times does forward run?',
      code: 'let n = 3\nn = n + 2\nrepeat(n) {\n  forward()\n}',
      choices: ['3', '2', '5', '6'],
      answer: 2,
      explain: 'n starts at 3, then n + 2 replaces it with 5, and repeat runs the body five times.',
      hint: 'Work out n just before the loop runs.',
    },
  },
  {
    conceptId: 'functions',
    title: 'Name a routine once',
    intro: 'A function gives a name to a group of commands so you can call it again later.',
    cards: [
      {
        title: 'Define, then call',
        body: 'Defining a function does not run it. It only teaches Byte the name. The commands run when you call that name.',
        code: 'function stair() {\n  forward()\n  turnLeft()\n  forward()\n  turnRight()\n}\n\nstair()\nstair()',
      },
      {
        title: 'One place to fix a bug',
        body: 'If the routine is wrong, you fix it once and every call is fixed. Without the function you would hunt through every copy.',
        code: 'stair()\nstair()\nstair()  // three calls, one definition',
      },
      {
        title: 'Small names, clear intent',
        body: 'A good name says what the routine does, not how. stair is better than twoForwardsAndATurn, because the caller only cares about the result.',
        code: 'function stair() { ... }\n\nstair() // reads like a sentence',
      },
    ],
    check: {
      id: 'check-functions',
      conceptId: 'functions',
      kind: 'choice',
      variant: 'prose',
      prompt:
        'A function named stair contains four commands. You call stair() four times. How many commands does Byte actually run?',
      choices: ['4', '8', '16', '1'],
      answer: 2,
      explain:
        'Each call runs the whole body of four commands, and there are four calls, so sixteen commands run in total.',
      hint: 'Commands inside the function x number of calls.',
    },
  },
]
