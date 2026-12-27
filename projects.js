/*
  projects.js: the five guided projects.

  Each project has:
    title     its name
    prompt    what the learner should build
    minutes   roughly how long it takes
    starter   the code already in the editor
    hint      help that stays hidden until it is opened
    solution  one answer that works, used by the automatic tests
    checks    the requirements, shown as a live checklist. Each one looks at the
              code and its output, and answers true or false
    run       returns the output when every check passes, or false if one does not
*/
const engines = () => window.CodeUpSandboxEngines;

const projectByLanguage = {
  JavaScript: {
    title: "Personalized name tag",
    prompt: "Store a name in a variable called learnerName, then print a two-line name tag that greets them.",
    minutes: 10,
    engine: "runJavaScriptPractice",
    starter: 'let learnerName = "";\n\n// Line 1: print a greeting that starts with Hello and uses learnerName\n\n// Line 2: print something you want to learn\n',
    hint: 'console.log("Hello, " + learnerName + "!"); prints the first line. Use one more console.log() for the second.',
    solution: 'let learnerName = "Avery";\nconsole.log("Hello, " + learnerName + "!");\nconsole.log("I want to learn JavaScript.");',
    checks: [
      ["learnerName holds a name", source => /\b(let|const)\s+learnerName\s*=\s*["'`][^"'`]+["'`]/.test(source)],
      ["The first line says hello using learnerName", (source, output) => {
        const name = source.match(/learnerName\s*=\s*["'`]([^"'`]+)["'`]/)?.[1];
        const first = output.split("\n")[0].toLowerCase();
        return Boolean(name) && first.includes("hello") && first.includes(name.toLowerCase()) && (source.match(/learnerName/g) || []).length > 1;
      }],
      ["It prints at least two lines", (source, output) => output.split("\n").filter(line => line.trim()).length >= 2]
    ]
  },
  "HTML & CSS": {
    title: "Profile card",
    prompt: "Build a profile card with a heading, a short paragraph, a background color, and rounded corners.",
    minutes: 15,
    engine: null,
    starter: '<article class="profile-card">\n  <!-- Add a heading and a paragraph -->\n\n</article>\n\n<style>\n.profile-card {\n  padding: 20px;\n}\n</style>',
    hint: "Add an h1 and a p inside the article. Then add background: lavender; and border-radius: 16px; to .profile-card.",
    solution: '<article class="profile-card">\n  <h1>My Profile</h1>\n  <p>I am learning to code!</p>\n</article>\n<style>\n.profile-card {\n  background: lavender;\n  padding: 20px;\n  border-radius: 16px;\n}\n</style>',
    checks: [
      ["Has a heading", source => /<h[12]\b[^>]*>\s*[^<\s][\s\S]*?<\/h[12]>/i.test(source)],
      ["Has a paragraph", source => /<p\b[^>]*>\s*[^<\s][\s\S]*?<\/p>/i.test(source)],
      ["The card has a background color", source => /\.profile-card\s*\{[^}]*background(-color)?\s*:\s*[^;}\s]/i.test(source)],
      ["The card has rounded corners", source => /\.profile-card\s*\{[^}]*border-radius\s*:\s*[^;}\s]/i.test(source)]
    ]
  },
  Python: {
    title: "Mini tip calculator",
    prompt: "Store a bill and a tip, write a function that adds them, and print the total.",
    minutes: 15,
    engine: "runPythonPractice",
    starter: "bill = 24\ntip = 5\n\n# Write a function called add_tip that returns bill plus tip\n\n# Store the answer in total, then print it\n",
    hint: "def add_tip(bill, tip): and then, indented, return bill + tip. After that: total = add_tip(bill, tip)",
    solution: "bill = 24\ntip = 5\n\ndef add_tip(bill, tip):\n    return bill + tip\n\ntotal = add_tip(bill, tip)\nprint(total)",
    checks: [
      ["Defines a function called add_tip", source => /^def\s+add_tip\s*\(/m.test(source)],
      ["Stores the answer in total", source => /^total\s*=\s*add_tip\(/m.test(source)],
      ["Prints the right total", (source, output) => {
        const bill = Number(source.match(/^bill\s*=\s*([\d.]+)/m)?.[1]);
        const tip = Number(source.match(/^tip\s*=\s*([\d.]+)/m)?.[1]);
        const printed = output.match(/[\d.]+/g) || [];
        return /print\(/.test(source) && printed.some(number => Math.abs(Number(number) - (bill + tip)) < 0.001);
      }]
    ]
  },
  SQL: {
    title: "Student score report",
    prompt: "Create a report of every student with a grade of 80 or more, with the best grade first.",
    minutes: 15,
    engine: "runSqlPractice",
    starter: "-- Show name and grade\n-- Keep grades of 80 or more\n-- Put the best grade first\nSELECT *\nFROM students;",
    hint: "The parts go in this order: SELECT name, grade, then FROM students, then WHERE grade >= 80, then ORDER BY grade DESC;",
    solution: "SELECT name, grade\nFROM students\nWHERE grade >= 80\nORDER BY grade DESC;",
    checks: [
      ["Shows only name and grade", (source, output) => /^name \| grade$/i.test(output.split("\n")[0])],
      ["Leaves out grades below 80", (source, output) => output.includes("Avery") && !output.includes("Mina")],
      ["The best grade is first", (source, output) => /^Sam\b/.test(output.split("\n")[1] || "")]
    ]
  },
  "Code Reading": {
    title: "Trace and repair",
    prompt: "This score counter should print 12, but it has two bugs. Step through it, find them, and fix them.",
    minutes: 10,
    engine: "runJavaScriptPractice",
    starter: "let score = 5;\nconst rounds = [1, 2, 4];\n\nfor (let i = 0; i < 2; i++) {\n  score = rounds[i];\n}\n\nconsole.log(score);",
    hint: "The loop should visit all three rounds. Inside it, each round should be added to the score instead of replacing it.",
    solution: "let score = 5;\nconst rounds = [1, 2, 4];\n\nfor (let i = 0; i < 3; i++) {\n  score += rounds[i];\n}\n\nconsole.log(score);",
    checks: [
      ["Still uses the loop and the rounds", source => /for\s*\(/.test(source) && /const rounds = \[1, 2, 4\]/.test(source)],
      ["Adds each round to the score", source => /score\s*(\+=|=\s*score\s*\+)/.test(source)],
      ["Prints 12", (source, output) => output.trim() === "12"]
    ]
  }
};

// Runs the code once, then answers every check. Code with an error gives empty output.
function reviewProject(project, source) {
  let output = "";
  if (project.engine) {
    try { output = engines()[project.engine](source); } catch { output = ""; }
  }
  return { output, results: project.checks.map(([label, test]) => ({ label, passed: Boolean(test(source, output)) })) };
}

for (const project of Object.values(projectByLanguage)) {
  project.review = source => reviewProject(project, source);
  project.run = source => {
    const { output, results } = reviewProject(project, source);
    return results.every(result => result.passed) ? output || "Your page meets every requirement." : false;
  };
}

// Lets the other files use the projects.
window.codeUpProjects = projectByLanguage;
