/**
 * Curated CodeUp lesson content. Kept separate from UI behavior so it is
 * straightforward to review, expand, and test the learning material.
 */
export const lessonCatalog = {
  JavaScript: {
    icon: "JS", description: "Make websites respond, calculate, and come alive.",
    lessons: [
      { title: "Meet JavaScript", concept: "JavaScript adds behavior to a webpage. A statement is an instruction the browser can run.", code: 'console.log("Hello, world!");', question: "What does console.log() do?", choices: ["Writes a value to the developer console", "Changes a page heading", "Creates a database"], answer: 0 },
      { title: "Variables and values", concept: "Variables give names to values. Use const when a value will not be reassigned and let when it may change.", code: 'const learner = "Avery";\nlet points = 10;\npoints = points + 5;\nconsole.log(learner, points);', question: "Which keyword is best when you do not plan to reassign a variable?", choices: ["const", "let", "print"], answer: 0 },
      { title: "Make decisions", concept: "An if/else statement runs different code depending on whether a condition is true.", code: 'const score = 82;\nif (score >= 70) {\n  console.log("Passed");\n} else {\n  console.log("Try again");\n}', question: "With score set to 82, which message appears?", choices: ["Try again", "Passed", "Neither"], answer: 1 },
      { title: "Repeat with loops", concept: "Loops repeat a block of code. A for loop is useful when you know how many repetitions you need.", code: 'for (let step = 1; step <= 3; step++) {\n  console.log(step);\n}', question: "How many times does this loop run?", choices: ["2", "3", "4"], answer: 1 },
      { title: "Write functions", concept: "Functions package reusable instructions. Parameters let you pass information into them.", code: 'function greet(name) {\n  return `Hello, ${name}!`;\n}\nconsole.log(greet("Kai"));', question: "What does return do?", choices: ["Sends a result back from a function", "Repeats the function forever", "Styles the output"], answer: 0 },
      { title: "Work with arrays", concept: "Arrays keep ordered collections. Use an index to access an item; the first index is zero.", code: 'const colors = ["coral", "blue", "mint"];\nconsole.log(colors[1]);', question: "Which item is at index 1?", choices: ["coral", "blue", "mint"], answer: 1 },
      { title: "Objects and properties", concept: "Objects group related information into key/value pairs.", code: 'const player = { name: "Mina", level: 4 };\nconsole.log(player.level);', question: "How do you read the level property?", choices: ["player->level", "player.level", "level.player"], answer: 1 },
      { title: "The DOM and events", concept: "The DOM represents the webpage. Event listeners let your code respond to clicks and other actions.", code: 'const button = document.querySelector("button");\nbutton.addEventListener("click", () => {\n  console.log("Clicked!");\n});', question: "What triggers the callback here?", choices: ["A button click", "A page refresh", "A database query"], answer: 0 }
    ]
  },
  "HTML & CSS": {
    icon: "</>", description: "Structure webpages with HTML and style them with CSS.",
    lessons: [
      { title: "Structure a webpage", concept: "HTML elements describe the meaning and structure of content. Most elements have an opening and closing tag.", code: '<main>\n  <h1>Hello, world!</h1>\n  <p>My first webpage.</p>\n</main>', question: "What does h1 usually represent?", choices: ["The main page heading", "A database table", "A navigation link"], answer: 0 },
      { title: "Elements and attributes", concept: "Attributes add information to an element. The href attribute tells a link where to go.", code: '<a href="https://example.com">Visit a site</a>', question: "Which attribute sets a link destination?", choices: ["src", "href", "class"], answer: 1 },
      { title: "Meet CSS selectors", concept: "CSS selectors choose which elements receive a style. A class selector starts with a dot.", code: '.highlight {\n  color: rebeccapurple;\n  font-weight: 700;\n}', question: "How do you select class='highlight'?", choices: ["#highlight", ".highlight", "highlight()"], answer: 1 },
      { title: "The box model", concept: "Every element is a box made of content, padding, border, and margin.", code: '.card {\n  padding: 16px;\n  border: 1px solid #ddd;\n  margin: 12px;\n}', question: "Which property adds space inside the border?", choices: ["margin", "padding", "outline"], answer: 1 },
      { title: "Flexible layouts", concept: "Flexbox arranges items along a row or column and makes alignment easier.", code: '.toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}', question: "Which property turns an element into a flex container?", choices: ["display: flex", "position: flex", "layout: row"], answer: 0 },
      { title: "Build with Grid", concept: "CSS Grid creates two-dimensional layouts with rows and columns.", code: '.gallery {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}', question: "What does 1fr represent in a grid?", choices: ["One fraction of available space", "One fixed pixel", "One row"], answer: 0 },
      { title: "Responsive design", concept: "Media queries apply styles when the viewport matches a condition, helping layouts adapt to phones and tablets.", code: '@media (max-width: 640px) {\n  .columns { grid-template-columns: 1fr; }\n}', question: "When does this media query apply?", choices: ["At widths of 640px or less", "Only on printers", "At widths above 640px"], answer: 0 },
      { title: "Forms and accessibility", concept: "Labels make form controls easier to understand and use. Connect a label's for value to an input id.", code: '<label for="email">Email address</label>\n<input id="email" type="email">', question: "Why connect a label to an input?", choices: ["It improves clarity and accessibility", "It encrypts the input", "It makes the input required"], answer: 0 }
    ]
  },
  Python: {
    icon: "Py", description: "Learn clear syntax and solve problems with Python.",
    lessons: [
      { title: "Your first program", concept: "The print() function displays information. Text values are written inside quotes.", code: 'print("Hello, world!")', question: "What does print() do?", choices: ["Displays output", "Creates a webpage", "Deletes a variable"], answer: 0 },
      { title: "Variables and types", concept: "Variables store values. Python has types such as strings, integers, floats, and booleans.", code: 'name = "Avery"\nage = 14\nready = True\nprint(name, age, ready)', question: "Which value is a boolean?", choices: ['"Avery"', "14", "True"], answer: 2 },
      { title: "Get user input", concept: "input() reads text typed by a user. Convert it with int() when you need a whole number.", code: 'age_text = input("Age: ")\nage = int(age_text)\nprint(age + 1)', question: "What does int() do?", choices: ["Converts a value to an integer", "Prints a value", "Creates a list"], answer: 0 },
      { title: "Conditions", concept: "if, elif, and else let a program choose which instructions to run.", code: 'temperature = 24\nif temperature > 30:\n    print("Hot")\nelse:\n    print("Comfortable")', question: "Which branch runs when temperature is 24?", choices: ["Hot", "Comfortable", "Both"], answer: 1 },
      { title: "Loops", concept: "A for loop can visit each item in a sequence. range(3) produces 0, 1, and 2.", code: 'for number in range(3):\n    print(number)', question: "How many values are produced by range(3)?", choices: ["2", "3", "4"], answer: 1 },
      { title: "Functions", concept: "Define a function with def. Parameters receive values and return sends a result back.", code: 'def double(number):\n    return number * 2\n\nprint(double(6))', question: "What is returned by double(6)?", choices: ["6", "8", "12"], answer: 2 },
      { title: "Lists and dictionaries", concept: "Lists store ordered items. Dictionaries map keys to values for descriptive lookups.", code: 'student = {"name": "Lee", "score": 95}\nprint(student["score"])', question: "Which expression reads the score?", choices: ['student["score"]', "student.score()", 'score["student"]'], answer: 0 },
      { title: "Debug and organize", concept: "Readable names, small functions, and clear error messages make programs easier to debug and maintain.", code: 'def average(total, count):\n    if count == 0:\n        return 0\n    return total / count\n\nprint(average(18, 3))', question: "Why check count == 0?", choices: ["To avoid division by zero", "To make a loop", "To rename a variable"], answer: 0 }
    ]
  },
  SQL: {
    icon: "SQL", description: "Explore data, write queries, and understand relational tables.",
    lessons: [
      { title: "Think in tables", concept: "A relational database stores information in tables. Columns describe fields and rows represent records.", code: 'students\n+----+--------+-------+\n| id | name   | grade |\n+----+--------+-------+\n|  1 | Mina   |  92   |\n|  2 | Jordan |  85   |', question: "What does one row represent?", choices: ["One record", "A column name", "A database server"], answer: 0 },
      { title: "Select columns", concept: "SELECT chooses which columns to return, and FROM names the table to read.", code: 'SELECT name, grade\nFROM students;', question: "Which table is queried?", choices: ["name", "grade", "students"], answer: 2 },
      { title: "Filter with WHERE", concept: "WHERE keeps only rows that match a condition.", code: 'SELECT name\nFROM students\nWHERE grade >= 90;', question: "What does WHERE do?", choices: ["Filters matching rows", "Renames the table", "Deletes every row"], answer: 0 },
      { title: "Sort results", concept: "ORDER BY sorts results. ASC is ascending and DESC is descending.", code: 'SELECT name, grade\nFROM students\nORDER BY grade DESC;', question: "What does DESC mean?", choices: ["Descending order", "Delete description", "Distinct columns"], answer: 0 },
      { title: "Add and update records", concept: "INSERT adds rows. UPDATE changes existing rows and should usually include a WHERE clause.", code: 'INSERT INTO students (name, grade)\nVALUES (\'Kai\', 88);', question: "Which statement adds a new row?", choices: ["SELECT", "INSERT INTO", "ORDER BY"], answer: 1 },
      { title: "Combine tables", concept: "JOIN combines related rows from tables using a matching key.", code: 'SELECT students.name, clubs.club_name\nFROM students\nJOIN clubs ON students.club_id = clubs.id;', question: "What connects the tables here?", choices: ["A matching club_id and id", "The ORDER BY clause", "A CSS class"], answer: 0 },
      { title: "Summarize data", concept: "Aggregate functions such as COUNT, AVG, MIN, and MAX summarize groups of values.", code: 'SELECT AVG(grade) AS class_average\nFROM students;', question: "What does AVG calculate?", choices: ["The average", "The number of tables", "The largest value"], answer: 0 },
      { title: "Safe data changes", concept: "DELETE removes rows. Preview the target with SELECT and use a precise WHERE condition before changing data.", code: 'SELECT * FROM students WHERE id = 2;\n-- After checking the row:\nDELETE FROM students WHERE id = 2;', question: "Why use WHERE with DELETE?", choices: ["To limit which rows are removed", "To sort the table", "To create a backup automatically"], answer: 0 }
    ]
  },
  "Code Reading": {
    icon: "Aa", description: "Build confidence by tracing, explaining, and debugging code.",
    lessons: [
      { title: "Read line by line", concept: "A program runs instructions in order unless a branch, loop, or function changes the flow.", code: 'let score = 2;\nscore += 3;\nconsole.log(score);', question: "What value is logged?", choices: ["2", "3", "5"], answer: 2 },
      { title: "Track variable changes", concept: "A variable can be updated. Keep a small trace table to follow its value after each statement.", code: 'let lives = 3;\nlives -= 1;\nlives += 2;\nconsole.log(lives);', question: "What is the final value of lives?", choices: ["2", "4", "6"], answer: 1 },
      { title: "Follow a condition", concept: "Evaluate the condition first, then follow only the branch that runs.", code: 'const member = true;\nif (member) {\n  console.log("Welcome");\n} else {\n  console.log("Join us");\n}', question: "Which message appears?", choices: ["Welcome", "Join us", "Both"], answer: 0 },
      { title: "Count loop steps", concept: "Check the starting value, condition, update, and body to understand a loop.", code: 'let total = 0;\nfor (let n = 1; n <= 3; n++) {\n  total += n;\n}\nconsole.log(total);', question: "What is total after the loop?", choices: ["3", "5", "6"], answer: 2 },
      { title: "Trace a function", concept: "When a function is called, follow its arguments into parameters and evaluate its return value.", code: 'function addTax(price) {\n  return price * 1.1;\n}\nconsole.log(addTax(10));', question: "What result does addTax(10) return?", choices: ["10", "11", "1.1"], answer: 1 },
      { title: "Spot common bugs", concept: "Common mistakes include misspelled names, wrong comparisons, off-by-one loops, and missing values.", code: 'const items = ["a", "b", "c"];\nconsole.log(items[3]);', question: "Why is the result undefined?", choices: ["Valid indexes are 0 through 2", "Arrays cannot hold text", "console.log cannot read arrays"], answer: 0 },
      { title: "Understand data flow", concept: "Data flows from inputs through transformations to outputs. Identify where each value is created and changed.", code: 'const price = 20;\nconst discount = 5;\nconst finalPrice = price - discount;\nconsole.log(finalPrice);', question: "Which value is the output?", choices: ["price", "discount", "finalPrice"], answer: 2 },
      { title: "Explain your reasoning", concept: "A strong code explanation describes what happens and why, not just the final output.", code: 'const tasks = ["plan", "build"];\ntasks.push("test");\nconsole.log(tasks.length);', question: "How many tasks are in the array?", choices: ["2", "3", "4"], answer: 1 }
    ]
  }
};;
