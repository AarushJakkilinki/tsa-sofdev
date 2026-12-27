/**
 * CodeUp lesson content. Kept separate from page behavior so that it is easy to
 * review, expand, and test the learning material.
 *
 * Every lesson has four steps: Learn, Try it, Quick check, and Your turn.
 *
 *   title     the lesson's name
 *   concept   the main idea, in a sentence or two
 *   points    three short things to remember
 *   code      the example (\n starts a new line)
 *   question  the quiz question
 *   choices   the possible answers (they are shuffled on the page)
 *   answer    the position of the right one, counting from 0
 *   why       the explanation shown after a correct answer
 *   practice  the coding challenge:
 *     task      what to build
 *     starter   the code already in the editor
 *     hint      help that stays hidden until it is asked for
 *     solution  one answer that works
 *     expect    the output the code must produce (left out for HTML & CSS)
 *     must      extra requirements, as [description, pattern] pairs
 */
export const lessonCatalog = {
  JavaScript: {
    icon: "JS", description: "Make websites respond, calculate, and come alive.",
    lessons: [
      {
        title: "Meet JavaScript",
        concept: "JavaScript adds behavior to a webpage. Each statement is one instruction, and the browser runs them from top to bottom.",
        points: ["console.log() prints a message so you can see what your code is doing.", "Text goes inside quotes. Coders call it a string.", "A semicolon marks the end of an instruction."],
        code: 'console.log("Hello, world!");',
        question: "What does console.log() do?", choices: ["Writes a value to the developer console", "Changes a page heading", "Creates a database"], answer: 0,
        why: "The console is a coder's notebook. console.log() writes there without changing what visitors see.",
        practice: { task: "Print two messages: first Hello, town! and then I can code!", starter: 'console.log("Hello, town!");\n// Print the second message below\n', hint: 'Copy the first line and change the text between the quotes to I can code!', solution: 'console.log("Hello, town!");\nconsole.log("I can code!");', expect: "Hello, town!\nI can code!" }
      },
      {
        title: "Variables and values",
        concept: "Variables give names to values, like labels on boxes. Use const when a value will not be reassigned and let when it may change.",
        points: ["const is the safe first choice.", "let allows the value to change later.", "Use the name without quotes to get the value back."],
        code: 'const learner = "Avery";\nlet points = 10;\npoints = points + 5;\nconsole.log(learner, points);',
        question: "Which keyword is best when you do not plan to reassign a variable?", choices: ["const", "let", "print"], answer: 0,
        why: "const protects a value from being changed by accident, and it tells other readers that it stays the same.",
        practice: { task: "Start coins at 20, add 15 to it, and print the result.", starter: "let coins = 20;\n// Add 15 to coins\n\nconsole.log(coins);", hint: "coins = coins + 15; works. So does the shortcut coins += 15;", solution: "let coins = 20;\ncoins += 15;\nconsole.log(coins);", expect: "35", must: [["Changes coins after creating it", /coins\s*(\+=|=\s*coins)/]] }
      },
      {
        title: "Make decisions",
        concept: "An if/else statement runs different code depending on whether a condition is true.",
        points: ["The condition goes inside parentheses.", ">= means greater than or equal to.", "Only one of the two branches runs."],
        code: 'const score = 82;\nif (score >= 70) {\n  console.log("Passed");\n} else {\n  console.log("Try again");\n}',
        question: "With score set to 82, which message appears?", choices: ["Try again", "Passed", "Neither"], answer: 1,
        why: "82 is at least 70, so the condition is true and the first branch runs. The else branch is skipped.",
        practice: { task: "The library opens at 9. Print Open when hour is 9 or later, and Closed otherwise.", starter: 'const hour = 10;\nif (hour < 9) {\n  console.log("Open");\n} else {\n  console.log("Closed");\n}', hint: "Look closely at the condition. When hour is 10, should hour < 9 be true?", solution: 'const hour = 10;\nif (hour >= 9) {\n  console.log("Open");\n} else {\n  console.log("Closed");\n}', expect: "Open", must: [["Keeps an if and an else", /if\s*\([\s\S]*else/]] }
      },
      {
        title: "Repeat with loops",
        concept: "Loops repeat a block of code. A for loop is useful when you know how many repetitions you need.",
        points: ["let step = 1 is where the loop starts.", "step <= 3 is checked before every round.", "step++ adds 1 after every round."],
        code: 'for (let step = 1; step <= 3; step++) {\n  console.log(step);\n}',
        question: "How many times does this loop run?", choices: ["2", "3", "4"], answer: 1,
        why: "It runs for 1, 2, and 3. When step becomes 4, the condition step <= 3 is false and the loop ends.",
        practice: { task: "Plant five trees. Use a loop to print Tree 1 through Tree 5.", starter: 'for (let tree = 1; tree <= 2; tree++) {\n  console.log("Tree " + tree);\n}', hint: "The middle part of the loop decides when to stop. Which number should tree reach?", solution: 'for (let tree = 1; tree <= 5; tree++) {\n  console.log("Tree " + tree);\n}', expect: "Tree 1\nTree 2\nTree 3\nTree 4\nTree 5", must: [["Uses a loop", /\b(for|while)\b/]] }
      },
      {
        title: "Write functions",
        concept: "Functions package reusable instructions. Parameters let you pass information into them.",
        points: ["Writing a function does not run it. Calling it does.", "return sends an answer back to the caller.", "`Hello, ${name}!` drops a value into text."],
        code: 'function greet(name) {\n  return `Hello, ${name}!`;\n}\nconsole.log(greet("Kai"));',
        question: "What does return do?", choices: ["Sends a result back from a function", "Repeats the function forever", "Styles the output"], answer: 0,
        why: "return hands a result back to the line that called the function, and it also ends the function.",
        practice: { task: "Finish the function double so that it returns number times 2.", starter: "function double(number) {\n  return number;\n}\nconsole.log(double(4));\nconsole.log(double(10));", hint: "Multiply with the * symbol.", solution: "function double(number) {\n  return number * 2;\n}\nconsole.log(double(4));\nconsole.log(double(10));", expect: "8\n20", must: [["Calculates inside the function", /return\s+[^;]*[*+]/]] }
      },
      {
        title: "Work with arrays",
        concept: "Arrays keep ordered collections. Use an index to access an item; the first index is zero.",
        points: ["Square brackets hold the items.", "colors[0] is the first item, not colors[1].", "colors.length tells you how many there are."],
        code: 'const colors = ["coral", "blue", "mint"];\nconsole.log(colors[1]);',
        question: "Which item is at index 1?", choices: ["coral", "blue", "mint"], answer: 1,
        why: "Counting starts at 0, so coral is 0, blue is 1, and mint is 2.",
        practice: { task: "Add bakery to the end of the array, then print how many shops there are.", starter: 'const shops = ["cafe", "library"];\n// Add "bakery" here\n\nconsole.log(shops.length);', hint: 'push() adds to the end of an array: shops.push("bakery");', solution: 'const shops = ["cafe", "library"];\nshops.push("bakery");\nconsole.log(shops.length);', expect: "3", must: [["Adds bakery with push", /\.push\(\s*["'`]bakery["'`]\s*\)/]] }
      },
      {
        title: "Objects and properties",
        concept: "Objects group related information into key/value pairs.",
        points: ["Each property has a name and a value.", "A dot reads a property: player.level", "You can change a property, even in a const object."],
        code: 'const player = { name: "Mina", level: 4 };\nconsole.log(player.level);',
        question: "How do you read the level property?", choices: ["player->level", "player.level", "level.player"], answer: 1,
        why: "Write the object first, then a dot, then the property you want from it.",
        practice: { task: "Raise the building's level to 2, then print Library is level 2.", starter: 'const building = { name: "Library", level: 1 };\n// Change the level here\n\nconsole.log(`${building.name} is level ${building.level}`);', hint: "Set a property the same way you set a variable: building.level = 2;", solution: 'const building = { name: "Library", level: 1 };\nbuilding.level = 2;\nconsole.log(`${building.name} is level ${building.level}`);', expect: "Library is level 2", must: [["Changes the level property", /building\.level\s*(=|\+=|\+\+)/]] }
      },
      {
        title: "The DOM and events",
        concept: "The DOM represents the webpage. Event listeners let your code respond to clicks and other actions.",
        points: ["querySelector() finds an element on the page.", "addEventListener() waits for something to happen.", "The function inside runs only after the click."],
        code: 'const button = document.querySelector("button");\nbutton.addEventListener("click", () => {\n  console.log("Clicked!");\n});\nbutton.click(); // Pretend that somebody clicked',
        question: "What triggers the callback here?", choices: ["A button click", "A page refresh", "A database query"], answer: 0,
        why: "The listener is waiting for \"click\". Nothing inside it runs until that event happens.",
        practice: { task: "Make the door print Welcome in! each time it is clicked.", starter: 'const door = document.querySelector("button");\ndoor.addEventListener("click", () => {\n  // Print the message here\n});\ndoor.click();\ndoor.click();', hint: "Put a console.log() between the curly braces of the listener.", solution: 'const door = document.querySelector("button");\ndoor.addEventListener("click", () => {\n  console.log("Welcome in!");\n});\ndoor.click();\ndoor.click();', expect: "Welcome in!\nWelcome in!", must: [["Uses a click listener", /addEventListener\(\s*["'`]click/]] }
      }
    ]
  },
  "HTML & CSS": {
    icon: "</>", description: "Structure webpages with HTML and style them with CSS.",
    lessons: [
      {
        title: "Structure a webpage",
        concept: "HTML elements describe the meaning and structure of content. Most elements have an opening and closing tag.",
        points: ["<h1> is the main heading.", "<p> is a paragraph.", "A closing tag has a slash: </p>"],
        code: '<main>\n  <h1>Hello, world!</h1>\n  <p>My first webpage.</p>\n</main>',
        question: "What does h1 usually represent?", choices: ["The main page heading", "A database table", "A navigation link"], answer: 0,
        why: "Headings run from h1, the most important, to h6. A page normally has one h1.",
        practice: { task: "Build a page with an h1 heading and a paragraph underneath it.", starter: "<main>\n  <h1>My Town</h1>\n</main>", hint: "Add <p>Your words here</p> under the heading.", solution: "<main>\n  <h1>My Town</h1>\n  <p>A friendly place to learn.</p>\n</main>", must: [["Has an h1 heading", /<h1[^>]*>\s*[^<\s][\s\S]*?<\/h1>/i], ["Has a paragraph with text", /<p[^>]*>\s*[^<\s][\s\S]*?<\/p>/i]] }
      },
      {
        title: "Elements and attributes",
        concept: "Attributes add information to an element. The href attribute tells a link where to go.",
        points: ["Attributes go inside the opening tag.", "They look like name=\"value\".", "href is for links, and src is for images."],
        code: '<a href="https://example.com">Visit a site</a>',
        question: "Which attribute sets a link destination?", choices: ["src", "href", "class"], answer: 1,
        why: "href is short for hypertext reference. Without it, the link has nowhere to go.",
        practice: { task: "This link goes nowhere. Give it an href of https://example.com", starter: "<p>Learn more on <a>our website</a>.</p>", hint: 'Write href="https://example.com" inside the <a> tag, after a space.', solution: '<p>Learn more on <a href="https://example.com">our website</a>.</p>', must: [["The link has the right href", /<a\s+[^>]*href\s*=\s*["']https:\/\/example\.com\/?["'][^>]*>/i], ["The link has words to click", /<a[^>]*>\s*[^<\s][\s\S]*?<\/a>/i]] }
      },
      {
        title: "Meet CSS selectors",
        concept: "CSS selectors choose which elements receive a style. A class selector starts with a dot.",
        points: [".highlight matches class=\"highlight\".", "p on its own matches every paragraph.", "Each rule ends with a semicolon."],
        code: '<p>Plain text and <span class="highlight">special text</span>.</p>\n<style>\n.highlight {\n  color: rebeccapurple;\n  font-weight: 700;\n}\n</style>',
        question: "How do you select class='highlight'?", choices: ["#highlight", ".highlight", "highlight()"], answer: 1,
        why: "A dot means class. A # means id, which is for one single element.",
        practice: { task: "Write a .sign rule that makes the text color tomato.", starter: '<h1 class="sign">Welcome to Oakridge</h1>\n<style>\n\n</style>', hint: "Start with .sign { and put color: tomato; inside.", solution: '<h1 class="sign">Welcome to Oakridge</h1>\n<style>\n.sign { color: tomato; }\n</style>', must: [["Selects the class with .sign", /\.sign\s*\{/], ["Sets the color to tomato", /\.sign\s*\{[^}]*(?<![-\w])color\s*:\s*tomato/i]] }
      },
      {
        title: "The box model",
        concept: "Every element is a box made of content, padding, border, and margin.",
        points: ["Padding is space inside the border.", "Margin is space outside the border.", "Together they give a page room to breathe."],
        code: '<div class="card">I am a box!</div>\n<style>\n.card {\n  padding: 16px;\n  border: 1px solid #bbb;\n  margin: 12px;\n}\n</style>',
        question: "Which property adds space inside the border?", choices: ["margin", "padding", "outline"], answer: 1,
        why: "Think of padding as the bubble wrap inside a parcel. Margin is the gap between parcels.",
        practice: { task: "This card is cramped. Give it 24px of padding and a solid border.", starter: '<div class="card">Code Library</div>\n<style>\n.card {\n  background: lightyellow;\n}\n</style>', hint: "Add padding: 24px; and border: 2px solid orange;", solution: '<div class="card">Code Library</div>\n<style>\n.card {\n  background: lightyellow;\n  padding: 24px;\n  border: 2px solid orange;\n}\n</style>', must: [["Has 24px of padding", /\.card\s*\{[^}]*padding\s*:\s*24px/i], ["Has a solid border", /\.card\s*\{[^}]*border\s*:[^;}]*solid/i]] }
      },
      {
        title: "Flexible layouts",
        concept: "Flexbox arranges items along a row or column and makes alignment easier.",
        points: ["display: flex goes on the parent.", "gap adds space between the children.", "justify-content moves them along the row."],
        code: '<div class="toolbar"><b>CodeUp</b><span>Learn</span><span>Play</span></div>\n<style>\n.toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n}\n</style>',
        question: "Which property turns an element into a flex container?", choices: ["display: flex", "position: flex", "layout: row"], answer: 0,
        why: "display: flex goes on the parent, and its children line up in a row right away.",
        practice: { task: "Line the three houses up in a row with a 12px gap between them.", starter: '<div class="street">\n  <div>House 1</div>\n  <div>House 2</div>\n  <div>House 3</div>\n</div>\n<style>\n.street div { background: skyblue; padding: 16px; }\n.street {\n\n}\n</style>', hint: "The parent .street needs display: flex; and gap: 12px;", solution: '<div class="street">\n  <div>House 1</div>\n  <div>House 2</div>\n  <div>House 3</div>\n</div>\n<style>\n.street div { background: skyblue; padding: 16px; }\n.street {\n  display: flex;\n  gap: 12px;\n}\n</style>', must: [["Turns the street into a flex container", /\.street\s*\{[^}]*display\s*:\s*flex/i], ["Has a 12px gap", /\.street\s*\{[^}]*gap\s*:\s*12px/i]] }
      },
      {
        title: "Build with Grid",
        concept: "CSS Grid creates two-dimensional layouts with rows and columns.",
        points: ["grid-template-columns sets the columns.", "1fr means one share of the free space.", "repeat(3, 1fr) saves you writing 1fr 1fr 1fr."],
        code: '<div class="gallery"><p>1</p><p>2</p><p>3</p><p>4</p><p>5</p><p>6</p></div>\n<style>\n.gallery {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\np { background: lavender; padding: 12px; margin: 0; }\n</style>',
        question: "What does 1fr represent in a grid?", choices: ["One fraction of available space", "One fixed pixel", "One row"], answer: 0,
        why: "fr is short for fraction. Three columns of 1fr share the width equally on any screen.",
        practice: { task: "Turn the town map into a grid with two equal columns.", starter: '<div class="map">\n  <p>Cafe</p><p>Library</p><p>Garden</p><p>Workshop</p>\n</div>\n<style>\np { background: palegreen; padding: 16px; margin: 4px; }\n.map {\n\n}\n</style>', hint: "Use display: grid; and grid-template-columns: 1fr 1fr;", solution: '<div class="map">\n  <p>Cafe</p><p>Library</p><p>Garden</p><p>Workshop</p>\n</div>\n<style>\np { background: palegreen; padding: 16px; margin: 4px; }\n.map {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n}\n</style>', must: [["Uses display: grid", /\.map\s*\{[^}]*display\s*:\s*grid/i], ["Has two equal columns", /grid-template-columns\s*:\s*(1fr\s+1fr|repeat\(\s*2\s*,\s*1fr\s*\))\s*[;}]/i]] }
      },
      {
        title: "Responsive design",
        concept: "Media queries apply styles when the viewport matches a condition, helping layouts adapt to phones and tablets.",
        points: ["max-width: 640px means 640px wide or narrower.", "The rules inside replace the earlier ones.", "Always test your page on a small screen."],
        code: '<div class="columns"><p>One</p><p>Two</p></div>\n<style>\n.columns { display: grid; grid-template-columns: 1fr 1fr; }\n@media (max-width: 640px) {\n  .columns { grid-template-columns: 1fr; }\n}\n</style>',
        question: "When does this media query apply?", choices: ["At widths of 640px or less", "Only on printers", "At widths above 640px"], answer: 0,
        why: "max-width sets the largest width that still counts, so every smaller screen matches too.",
        practice: { task: "On screens 600px wide or less, make the h1 font size 24px.", starter: "<h1>Oakridge News</h1>\n<style>\nh1 { font-size: 48px; }\n\n</style>", hint: "Wrap a second h1 rule in @media (max-width: 600px) { ... }", solution: "<h1>Oakridge News</h1>\n<style>\nh1 { font-size: 48px; }\n@media (max-width: 600px) {\n  h1 { font-size: 24px; }\n}\n</style>", must: [["Has a media query for 600px or less", /@media[^{]*\(\s*max-width\s*:\s*600px\s*\)/i], ["Makes the h1 24px inside it", /@media[^{]*\{\s*h1\s*\{[^}]*font-size\s*:\s*24px/i]] }
      },
      {
        title: "Forms and accessibility",
        concept: "Labels make form controls easier to understand and use. Connect a label's for value to an input id.",
        points: ["The label's for must match the input's id.", "Clicking the label then selects the input.", "Screen readers say the label out loud."],
        code: '<label for="email">Email address</label>\n<input id="email" type="email">',
        question: "Why connect a label to an input?", choices: ["It improves clarity and accessibility", "It encrypts the input", "It makes the input required"], answer: 0,
        why: "A connected label helps everyone: it is a bigger click target, and screen readers can announce it.",
        practice: { task: "Connect the label to the input so that both use the name username.", starter: '<label>Username</label>\n<input type="text">', hint: 'Add for="username" to the label and id="username" to the input.', solution: '<label for="username">Username</label>\n<input id="username" type="text">', must: [['The label has for="username"', /<label\s+[^>]*for\s*=\s*["']username["']/i], ['The input has id="username"', /<input\s+[^>]*id\s*=\s*["']username["']/i]] }
      }
    ]
  },
  Python: {
    icon: "Py", description: "Learn clear syntax and solve problems with Python.",
    lessons: [
      {
        title: "Your first program",
        concept: "The print() function displays information. Text values are written inside quotes.",
        points: ["print() shows whatever is inside the parentheses.", "Text needs quotes. Numbers do not.", "Each print() starts a new line."],
        code: 'print("Hello, world!")',
        question: "What does print() do?", choices: ["Displays output", "Creates a webpage", "Deletes a variable"], answer: 0,
        why: "print() sends a value to the screen. It is the quickest way to see what a program is doing.",
        practice: { task: "Print Welcome on one line and To Oakridge on the next.", starter: 'print("Welcome")\n# Print the next line below\n', hint: 'You need a second print(), with "To Oakridge" in quotes.', solution: 'print("Welcome")\nprint("To Oakridge")', expect: "Welcome\nTo Oakridge" }
      },
      {
        title: "Variables and types",
        concept: "Variables store values. Python has types such as strings, integers, floats, and booleans.",
        points: ["You do not need let or const in Python.", "True and False start with a capital letter.", "Commas in print() add spaces for you."],
        code: 'name = "Avery"\nage = 14\nready = True\nprint(name, age, ready)',
        question: "Which value is a boolean?", choices: ['"Avery"', "14", "True"], answer: 2,
        why: "A boolean is either True or False. \"Avery\" is a string, and 14 is an integer.",
        practice: { task: "Create a variable called town that holds Oakridge, then print town and houses.", starter: "houses = 12\n# Create town here\n\nprint(town, houses)", hint: 'Write town = "Oakridge" on the empty line.', solution: 'houses = 12\ntown = "Oakridge"\nprint(town, houses)', expect: "Oakridge 12", must: [["Creates a town variable", /^town\s*=/m]] }
      },
      {
        title: "Get user input",
        concept: "input() reads text typed by a user. Convert it with int() when you need a whole number.",
        points: ["input() always gives you text.", "int() turns \"14\" into the number 14.", "You cannot do math with text."],
        code: 'age_text = input("Age: ")\nage = int(age_text)\nprint(age + 1)',
        question: "What does int() do?", choices: ["Converts a value to an integer", "Prints a value", "Creates a list"], answer: 0,
        why: "\"14\" in quotes is text. int(\"14\") is the whole number 14, so you can calculate with it.",
        practice: { task: "The price arrives as text. Turn it into a number and print the cost of 2.", starter: 'price_text = "15"\nprice = price_text\nprint(price * 2)', hint: "Text times 2 repeats the text. Wrap price_text in int( ) first.", solution: 'price_text = "15"\nprice = int(price_text)\nprint(price * 2)', expect: "30", must: [["Converts with int()", /int\(/]] }
      },
      {
        title: "Conditions",
        concept: "if, elif, and else let a program choose which instructions to run.",
        points: ["Each condition line ends with a colon.", "Indent the code that belongs inside by 4 spaces.", "elif checks another condition."],
        code: 'temperature = 24\nif temperature > 30:\n    print("Hot")\nelse:\n    print("Comfortable")',
        question: "Which branch runs when temperature is 24?", choices: ["Hot", "Comfortable", "Both"], answer: 1,
        why: "24 is not greater than 30, so the condition is False and Python runs the else branch.",
        practice: { task: "Add an else so that the program prints Take a coat when it is not raining.", starter: 'raining = False\nif raining:\n    print("Take an umbrella")\n', hint: "else: lines up with if, and its print() is indented.", solution: 'raining = False\nif raining:\n    print("Take an umbrella")\nelse:\n    print("Take a coat")', expect: "Take a coat", must: [["Has an else branch", /^else\s*:/m]] }
      },
      {
        title: "Loops",
        concept: "A for loop can visit each item in a sequence. range(3) produces 0, 1, and 2.",
        points: ["range() starts at 0 unless you say otherwise.", "range(1, 4) gives 1, 2, and 3.", "The indented lines repeat."],
        code: 'for number in range(3):\n    print(number)',
        question: "How many values are produced by range(3)?", choices: ["2", "3", "4"], answer: 1,
        why: "range(3) gives three values: 0, 1, and 2. It stops before it reaches 3.",
        practice: { task: "Print the numbers 1 to 4 with a loop.", starter: "for number in range(4):\n    print(number)", hint: "range(start, stop) begins at start and ends just before stop.", solution: "for number in range(1, 5):\n    print(number)", expect: "1\n2\n3\n4", must: [["Uses a for loop", /^for\s/m]] }
      },
      {
        title: "Functions",
        concept: "Define a function with def. Parameters receive values and return sends a result back.",
        points: ["def starts a function definition.", "Indent everything inside it.", "return sends the answer back."],
        code: 'def double(number):\n    return number * 2\n\nprint(double(6))',
        question: "What is returned by double(6)?", choices: ["6", "8", "12"], answer: 2,
        why: "number becomes 6 inside the function, and 6 * 2 is 12.",
        practice: { task: "Write a function called area that returns width times height.", starter: "def area(width, height):\n    return 0\n\nprint(area(3, 4))\nprint(area(5, 5))", hint: "Replace the 0 with width * height.", solution: "def area(width, height):\n    return width * height\n\nprint(area(3, 4))\nprint(area(5, 5))", expect: "12\n25", must: [["Uses both parameters", /return\s+.*(width.*height|height.*width)/]] }
      },
      {
        title: "Lists and dictionaries",
        concept: "Lists store ordered items. Dictionaries map keys to values for descriptive lookups.",
        points: ["Lists use [ ] and dictionaries use { }.", "Read a dictionary with its key: student[\"name\"]", "Setting a new key adds it."],
        code: 'student = {"name": "Lee", "score": 95}\nprint(student["score"])',
        question: "Which expression reads the score?", choices: ['student["score"]', "student.score()", 'score["student"]'], answer: 0,
        why: "Write the dictionary's name, then the key in square brackets. The key is text, so it needs quotes.",
        practice: { task: "Use a loop to add up every price in the list, then print the total.", starter: "prices = [4, 6, 10]\ntotal = 0\n# Loop over prices here\n\nprint(total)", hint: "for price in prices: and then, indented below it, total += price", solution: "prices = [4, 6, 10]\ntotal = 0\nfor price in prices:\n    total += price\n\nprint(total)", expect: "20", must: [["Loops over the list", /for\s+\w+\s+in\s+prices/]] }
      },
      {
        title: "Debug and organize",
        concept: "Readable names, small functions, and clear error messages make programs easier to debug and maintain.",
        points: ["Check for unusual values first.", "Test one small part at a time.", "Read the error message. It names the line."],
        code: 'def average(total, count):\n    if count == 0:\n        return 0\n    return total / count\n\nprint(average(18, 3))',
        question: "Why check count == 0?", choices: ["To avoid division by zero", "To make a loop", "To rename a variable"], answer: 0,
        why: "Dividing by zero stops a program with an error. Checking first keeps it running.",
        practice: { task: "This program has a bug. Fix it so that it prints Total: 9.", starter: 'def add(a, b):\n    return a - b\n\nresult = add(4, 5)\nprint("Total:", reslt)', hint: "There are two mistakes: one symbol inside the function, and one spelling.", solution: 'def add(a, b):\n    return a + b\n\nresult = add(4, 5)\nprint("Total:", result)', expect: "Total: 9", must: [["The function adds", /return\s+(a\s*\+\s*b|b\s*\+\s*a)/]] }
      }
    ]
  },
  SQL: {
    icon: "SQL", description: "Explore data, write queries, and understand relational tables.",
    lessons: [
      {
        title: "Think in tables",
        concept: "A relational database stores information in tables. Columns describe fields and rows represent records.",
        points: ["One row is one thing, such as one student.", "One column is one fact, such as a grade.", "SELECT * shows every column."],
        code: 'SELECT *\nFROM students;',
        question: "What does one row represent?", choices: ["One record", "A column name", "A database server"], answer: 0,
        why: "Each row describes one student. The columns say what we know about each of them.",
        practice: { task: "Show everything in the clubs table.", starter: "SELECT *\nFROM students;", hint: "Only the table's name needs to change.", solution: "SELECT *\nFROM clubs;", expect: "id | club_name\n1 | Robotics\n2 | Art\n3 | Chess" }
      },
      {
        title: "Select columns",
        concept: "SELECT chooses which columns to return, and FROM names the table to read.",
        points: ["Separate columns with commas.", "They appear in the order you write them.", "Ask only for what you need."],
        code: 'SELECT name, grade\nFROM students;',
        question: "Which table is queried?", choices: ["name", "grade", "students"], answer: 2,
        why: "The table always follows FROM. name and grade are columns inside it.",
        practice: { task: "Show each student's grade first and then their name.", starter: "SELECT name\nFROM students;", hint: "List both columns after SELECT, with grade before name.", solution: "SELECT grade, name\nFROM students;", expect: "grade | name\n92 | Avery\n85 | Jordan\n97 | Sam\n78 | Mina\n88 | Kai" }
      },
      {
        title: "Filter with WHERE",
        concept: "WHERE keeps only rows that match a condition.",
        points: ["Use =, <, >, <=, and >= to compare.", "Put text inside 'single quotes'.", "AND means that both must be true."],
        code: 'SELECT name\nFROM students\nWHERE grade >= 90;',
        question: "What does WHERE do?", choices: ["Filters matching rows", "Renames the table", "Deletes every row"], answer: 0,
        why: "WHERE checks every row and keeps only those where the condition is true.",
        practice: { task: "Show the names of students with a grade below 88.", starter: "SELECT name\nFROM students;", hint: "Add WHERE grade < 88 before the semicolon.", solution: "SELECT name\nFROM students\nWHERE grade < 88;", expect: "name\nJordan\nMina", must: [["Uses WHERE", /\bwhere\b/i]] }
      },
      {
        title: "Sort results",
        concept: "ORDER BY sorts results. ASC is ascending and DESC is descending.",
        points: ["ORDER BY goes near the end of the query.", "ASC is the default.", "LIMIT 3 keeps only the first three rows."],
        code: 'SELECT name, grade\nFROM students\nORDER BY grade DESC;',
        question: "What does DESC mean?", choices: ["Descending order", "Delete description", "Distinct columns"], answer: 0,
        why: "Descending goes from high to low, so the highest grade comes first.",
        practice: { task: "Show the names of all students in alphabetical order.", starter: "SELECT name\nFROM students;", hint: "Sort by the name column. Ascending order runs from A to Z.", solution: "SELECT name\nFROM students\nORDER BY name;", expect: "name\nAvery\nJordan\nKai\nMina\nSam", must: [["Uses ORDER BY", /order\s+by/i]] }
      },
      {
        title: "Add and update records",
        concept: "INSERT adds rows. UPDATE changes existing rows and should usually include a WHERE clause.",
        points: ["List the columns, then the matching values.", "UPDATE ... SET changes rows that exist.", "Without WHERE, UPDATE changes every row!"],
        code: "INSERT INTO students (name, grade)\nVALUES ('Riley', 88);\n\nSELECT name, grade FROM students;",
        question: "Which statement adds a new row?", choices: ["SELECT", "INSERT INTO", "ORDER BY"], answer: 1,
        why: "INSERT INTO adds a new record. SELECT only reads the data that is already there.",
        practice: { task: "Change Mina's grade to 90. The second query then shows the result.", starter: "UPDATE students\nSET grade = 0\nWHERE name = 'Mina';\n\nSELECT name, grade FROM students WHERE name = 'Mina';", hint: "Look at the number after SET.", solution: "UPDATE students\nSET grade = 90\nWHERE name = 'Mina';\n\nSELECT name, grade FROM students WHERE name = 'Mina';", expect: "1 row updated.\nname | grade\nMina | 90" }
      },
      {
        title: "Combine tables",
        concept: "JOIN combines related rows from tables using a matching key.",
        points: ["ON says which columns must match.", "students.name means the name in students.", "Ids connect one table to another."],
        code: 'SELECT students.name, clubs.club_name\nFROM students\nJOIN clubs ON students.club_id = clubs.id;',
        question: "What connects the tables here?", choices: ["A matching club_id and id", "The ORDER BY clause", "A CSS class"], answer: 0,
        why: "Each student stores a club_id. JOIN finds the club whose id is the same number.",
        practice: { task: "List only the names of the students in the Robotics club.", starter: "SELECT students.name\nFROM students\nJOIN clubs ON students.club_id = clubs.id;", hint: "Add WHERE clubs.club_name = 'Robotics' at the end.", solution: "SELECT students.name\nFROM students\nJOIN clubs ON students.club_id = clubs.id\nWHERE clubs.club_name = 'Robotics';", expect: "name\nAvery\nSam", must: [["Joins the two tables", /\bjoin\s+clubs\b/i]] }
      },
      {
        title: "Summarize data",
        concept: "Aggregate functions such as COUNT, AVG, MIN, and MAX summarize groups of values.",
        points: ["COUNT(*) counts rows.", "AS gives the answer a clear name.", "GROUP BY makes one row per group."],
        code: 'SELECT AVG(grade) AS class_average\nFROM students;',
        question: "What does AVG calculate?", choices: ["The average", "The number of tables", "The largest value"], answer: 0,
        why: "AVG adds the values together and divides by how many there are.",
        practice: { task: "Find the highest grade, and name the column best.", starter: "SELECT grade\nFROM students;", hint: "Use MAX(grade) AS best", solution: "SELECT MAX(grade) AS best\nFROM students;", expect: "best\n97", must: [["Uses MAX", /max\s*\(/i]] }
      },
      {
        title: "Safe data changes",
        concept: "DELETE removes rows. Preview the target with SELECT and use a precise WHERE condition before changing data.",
        points: ["Run SELECT first to check your WHERE.", "DELETE without WHERE empties the table.", "Real databases have no undo button."],
        code: 'SELECT * FROM students WHERE id = 2;\n-- After checking the row:\nDELETE FROM students WHERE id = 2;',
        question: "Why use WHERE with DELETE?", choices: ["To limit which rows are removed", "To sort the table", "To create a backup automatically"], answer: 0,
        why: "Without WHERE, DELETE removes every row in the table. WHERE keeps the change small and safe.",
        practice: { task: "This would delete everyone! Make it remove only the student with id 4.", starter: "DELETE FROM students;\n\nSELECT name FROM students;", hint: "Put WHERE id = 4 before the first semicolon.", solution: "DELETE FROM students WHERE id = 4;\n\nSELECT name FROM students;", expect: "1 row deleted.\nname\nAvery\nJordan\nSam\nKai", must: [["Uses WHERE with DELETE", /delete\s+from\s+students\s+where/i]] }
      }
    ]
  },
  "Code Reading": {
    icon: "Aa", description: "Build confidence by tracing, explaining, and debugging code.",
    lessons: [
      {
        title: "Read line by line",
        concept: "A program runs instructions in order unless a branch, loop, or function changes the flow.",
        points: ["Start at the top and go one line at a time.", "+= means add to the current value.", "Say each line out loud in plain words."],
        code: 'let score = 2;\nscore += 3;\nconsole.log(score);',
        question: "What value is logged?", choices: ["2", "3", "5"], answer: 2,
        why: "score starts at 2. The second line adds 3, so 5 is printed.",
        practice: { task: "Change only the first line so that the program prints 10.", starter: "let score = 2;\nscore += 3;\nconsole.log(score);", hint: "Work backwards: which number plus 3 makes 10?", solution: "let score = 7;\nscore += 3;\nconsole.log(score);", expect: "10", must: [["Keeps the line score += 3", /score\s*\+=\s*3\b/]] }
      },
      {
        title: "Track variable changes",
        concept: "A variable can be updated. Keep a small trace table to follow its value after each statement.",
        points: ["Write down the value after every line.", "Only the newest value matters.", "Press Step through to check your table."],
        code: 'let lives = 3;\nlives -= 1;\nlives += 2;\nconsole.log(lives);',
        question: "What is the final value of lives?", choices: ["2", "4", "6"], answer: 1,
        why: "3 becomes 2 after losing one life, and then 4 after gaining two.",
        practice: { task: "Add one line so that the final value of lives is 8.", starter: "let lives = 3;\nlives -= 1;\nlives += 2;\n// Add one line here\n\nconsole.log(lives);", hint: "lives is 4 when it reaches your line. Double it, or add 4.", solution: "let lives = 3;\nlives -= 1;\nlives += 2;\nlives *= 2;\nconsole.log(lives);", expect: "8", must: [["Keeps the first three lines", /let lives = 3;\s*lives -= 1;\s*lives \+= 2;/]] }
      },
      {
        title: "Follow a condition",
        concept: "Evaluate the condition first, then follow only the branch that runs.",
        points: ["Decide: true or false?", "Skip the other branch completely.", "Carry on below the closing brace."],
        code: 'const member = true;\nif (member) {\n  console.log("Welcome");\n} else {\n  console.log("Join us");\n}',
        question: "Which message appears?", choices: ["Welcome", "Join us", "Both"], answer: 0,
        why: "member is true, so the first branch runs and the else branch is skipped.",
        practice: { task: "Change one value so that the program prints Join us.", starter: 'const member = true;\nif (member) {\n  console.log("Welcome");\n} else {\n  console.log("Join us");\n}', hint: "The else branch runs when the condition is false.", solution: 'const member = false;\nif (member) {\n  console.log("Welcome");\n} else {\n  console.log("Join us");\n}', expect: "Join us", must: [["Keeps both messages", /Welcome[\s\S]*Join us/]] }
      },
      {
        title: "Count loop steps",
        concept: "Check the starting value, condition, update, and body to understand a loop.",
        points: ["List the value of n for each round.", "Update total after each round.", "Check the last round with extra care."],
        code: 'let total = 0;\nfor (let n = 1; n <= 3; n++) {\n  total += n;\n}\nconsole.log(total);',
        question: "What is total after the loop?", choices: ["3", "5", "6"], answer: 2,
        why: "The loop adds 1, then 2, then 3. 1 + 2 + 3 is 6.",
        practice: { task: "Change the loop so that it adds 1 to 5 and prints 15.", starter: "let total = 0;\nfor (let n = 1; n <= 3; n++) {\n  total += n;\n}\nconsole.log(total);", hint: "The last number to be added should be 5.", solution: "let total = 0;\nfor (let n = 1; n <= 5; n++) {\n  total += n;\n}\nconsole.log(total);", expect: "15", must: [["Still uses the loop", /for\s*\([\s\S]*total\s*\+=\s*n/]] }
      },
      {
        title: "Trace a function",
        concept: "When a function is called, follow its arguments into parameters and evaluate its return value.",
        points: ["Match each argument to a parameter.", "Work through the body with those values.", "Put the result back where the call was."],
        code: 'function addTip(price) {\n  return price + 2;\n}\nconsole.log(addTip(10));',
        question: "What result does addTip(10) return?", choices: ["10", "12", "2"], answer: 1,
        why: "price is 10 inside the function, and 10 + 2 is 12.",
        practice: { task: "Call the function with a different number so that the program prints 50.", starter: "function addTip(price) {\n  return price + 2;\n}\nconsole.log(addTip(10));", hint: "Which price plus 2 makes 50?", solution: "function addTip(price) {\n  return price + 2;\n}\nconsole.log(addTip(48));", expect: "50", must: [["Keeps return price + 2", /return price \+ 2/]] }
      },
      {
        title: "Spot common bugs",
        concept: "Common mistakes include misspelled names, wrong comparisons, off-by-one loops, and missing values.",
        points: ["The last index is length minus 1.", "undefined often means nothing is there.", "Compare every name, letter by letter."],
        code: 'const items = ["a", "b", "c"];\nconsole.log(items[3]);',
        question: "Why is the result undefined?", choices: ["Valid indexes are 0 through 2", "Arrays cannot hold text", "console.log cannot read arrays"], answer: 0,
        why: "Three items use the indexes 0, 1, and 2. Nothing is stored at index 3.",
        practice: { task: "Fix the bug so that the program prints the last item, c.", starter: 'const items = ["a", "b", "c"];\nconsole.log(items[3]);', hint: "Counting starts at 0. Which index does the third item have?", solution: 'const items = ["a", "b", "c"];\nconsole.log(items[2]);', expect: "c", must: [["Reads from the items array", /items\s*(\[|\.)/]] }
      },
      {
        title: "Understand data flow",
        concept: "Data flows from inputs through transformations to outputs. Identify where each value is created and changed.",
        points: ["Inputs are the values you start with.", "Transformations calculate something new.", "Outputs are what the program shows."],
        code: 'const price = 20;\nconst discount = 5;\nconst finalPrice = price - discount;\nconsole.log(finalPrice);',
        question: "Which value is the output?", choices: ["price", "discount", "finalPrice"], answer: 2,
        why: "price and discount are inputs. finalPrice is calculated from them and then printed.",
        practice: { task: "Add a shipping cost of 3 to finalPrice, so that the program prints 18.", starter: "const price = 20;\nconst discount = 5;\nconst shipping = 3;\nconst finalPrice = price - discount;\nconsole.log(finalPrice);", hint: "Use the shipping variable in the finalPrice line.", solution: "const price = 20;\nconst discount = 5;\nconst shipping = 3;\nconst finalPrice = price - discount + shipping;\nconsole.log(finalPrice);", expect: "18", must: [["Uses shipping in the calculation", /finalPrice\s*=[^;\n]*shipping/]] }
      },
      {
        title: "Explain your reasoning",
        concept: "A strong code explanation describes what happens and why, not just the final output.",
        points: ["Say what each value is for.", "Explain what changed and why.", "Pretend you are teaching a friend."],
        code: 'const tasks = ["plan", "build"];\ntasks.push("test");\nconsole.log(tasks.length);',
        question: "How many tasks are in the array?", choices: ["2", "3", "4"], answer: 1,
        why: "The array starts with two tasks. push() adds \"test\" to the end, which makes three.",
        practice: { task: "Finish the comment that explains the push line, then add share so that 4 is printed.", starter: 'const tasks = ["plan", "build"];\n// This line:\ntasks.push("test");\n\nconsole.log(tasks.length);', hint: 'Write a few words after "This line:" and add tasks.push("share");', solution: 'const tasks = ["plan", "build"];\n// This line: adds test to the end of the list\ntasks.push("test");\ntasks.push("share");\nconsole.log(tasks.length);', expect: "4", must: [["Explains the push line in a comment", /\/\/\s*This line:[ \t]*\S+[ \t]+\S+/i], ["Adds share", /["'`]share["'`]/]] }
      }
    ]
  }
};

/*
  Extra questions for the Coding Games and for Town Defense.
    predict   choose what the program prints
    logic     choose true or false
    bug       click the line with the mistake (line numbers start at 1)
    sequence  put the lines in order (they are written here in the right order)
*/
export const gameQuestions = {
  predict: [
    { code: "let points = 4;\npoints += 3;\nconsole.log(points);", choices: ["4", "7", "12"], answer: 1, why: "points starts at 4, then 3 is added." },
    { code: 'const word = "code";\nconsole.log(word.length);', choices: ["4", "code", "5"], answer: 0, why: "length counts the characters in code, and there are four." },
    { code: "for i in range(2):\n    print(i)", language: "Python", choices: ["0 then 1", "1 then 2", "0, 1, then 2"], answer: 0, why: "range(2) starts at 0 and stops before 2." },
    { code: 'console.log("2" + "3");', choices: ["5", "23", "An error"], answer: 1, why: "Both values are text, so + joins them together." },
    { code: "const list = [5, 8, 13];\nconsole.log(list[0] + list[2]);", choices: ["13", "18", "21"], answer: 1, why: "Index 0 is 5 and index 2 is 13. Together they make 18." },
    { code: "x = 10\nx = x - 4\nx = x * 2\nprint(x)", language: "Python", choices: ["2", "12", "16"], answer: 1, why: "10 - 4 is 6, and 6 * 2 is 12." },
    { code: "function half(n) {\n  return n / 2;\n}\nconsole.log(half(half(20)));", choices: ["10", "5", "20"], answer: 1, why: "The inner call gives 10, and half of 10 is 5." },
    { code: "let n = 1;\nwhile (n < 10) {\n  n = n * 3;\n}\nconsole.log(n);", choices: ["9", "10", "27"], answer: 2, why: "n becomes 3, then 9. 9 is still less than 10, so it becomes 27." },
    { code: "print(7 // 2)", language: "Python", choices: ["3.5", "3", "4"], answer: 1, why: "// divides and drops the part after the decimal point." }
  ],
  logic: [
    { code: "const age = 16;\nage >= 13", choices: ["true", "false"], answer: 0, why: "16 is greater than 13." },
    { code: "const sunny = true;\nconst warm = false;\nsunny && warm", choices: ["true", "false"], answer: 1, why: "&& needs both sides to be true, and warm is false." },
    { code: "const sunny = true;\nconst warm = false;\nsunny || warm", choices: ["true", "false"], answer: 0, why: "|| needs only one side to be true." },
    { code: "!(5 > 3)", choices: ["true", "false"], answer: 1, why: "5 > 3 is true, and ! flips it to false." },
    { code: '"7" === 7', choices: ["true", "false"], answer: 1, why: "One is text and the other is a number, so === says they are different." },
    { code: "const n = 12;\nn % 2 === 0", choices: ["true", "false"], answer: 0, why: "12 divided by 2 leaves nothing over, so 12 is even." },
    { code: "10 > 5 && 10 < 8", choices: ["true", "false"], answer: 1, why: "The first part is true, but 10 is not less than 8." },
    { code: '"cat" !== "Cat"', choices: ["true", "false"], answer: 0, why: "Capital letters matter, so these are different." },
    { code: "const lives = 0;\nlives > 0 || lives === 0", choices: ["true", "false"], answer: 0, why: "The second part is true, and || needs only one." }
  ],
  bug: [
    { goal: "It should print 10.", code: "const score = 10;\nconst bonus = 2;\nconsole.log(socre);", line: 3, why: "The variable is named score, but line 3 says socre." },
    { goal: "It should print 1, 2, 3.", code: "let n = 1;\nwhile (n < 3) {\n  console.log(n);\n  n = n + 1;\n}", line: 2, why: "n < 3 stops at 2. It should be n <= 3." },
    { goal: "It should print the first color.", code: 'const colors = ["red", "blue"];\nconst first = colors[1];\nconsole.log(first);', line: 2, why: "The first item is at index 0, not 1." },
    { goal: "It should say that 90 is a pass.", code: 'const grade = 90;\nif (grade < 70) {\n  console.log("Pass");\n} else {\n  console.log("Not yet");\n}', line: 2, why: "The comparison points the wrong way. It should be grade >= 70." },
    { goal: "It should add two numbers.", code: "def add(a, b):\n    total = a + b\n    return a\n\nprint(add(2, 3))", language: "Python", line: 3, why: "The function returns a, but the answer is stored in total." },
    { goal: "It should count to a total of 6.", code: "total = 0\nfor n in [1, 2, 3]:\n    total = n\nprint(total)", language: "Python", line: 3, why: "total = n replaces the total each time. It should be total += n." },
    { goal: "It should change coins to 5.", code: "const coins = 0;\nconst reward = 5;\ncoins = coins + reward;\nconsole.log(coins);", line: 1, why: "A const cannot change. coins should be made with let." }
  ],
  sequence: [
    { goal: "Print a greeting made from a name.", lines: ['const name = "Kai";', 'const message = "Hi, " + name;', "console.log(message);"], why: "Create the name, use it to build the message, then print it." },
    { goal: "Add up the numbers 1 to 3.", lines: ["let total = 0;", "for (let n = 1; n <= 3; n++) {", "  total += n;", "}", "console.log(total);"], why: "The total must exist before the loop, and it is printed after the loop ends." },
    { goal: "Define a function and use it.", lines: ["def square(n):", "    return n * n", "", "answer = square(4)", "print(answer)"].filter(Boolean), language: "Python", why: "Python must read the function before a line can call it." },
    { goal: "Find the top student.", lines: ["SELECT name, grade", "FROM students", "WHERE grade >= 80", "ORDER BY grade DESC", "LIMIT 1;"], language: "SQL", why: "SQL is always written as SELECT, FROM, WHERE, ORDER BY, LIMIT." },
    { goal: "Print Open or Closed.", lines: ["const hour = 10;", "if (hour >= 9) {", '  console.log("Open");', "} else {", '  console.log("Closed");', "}"], why: "The value comes first, then the if branch, and then the else branch." }
  ]
};
