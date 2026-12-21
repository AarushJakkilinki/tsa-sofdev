function splitArguments(source, separator = ",") {
  const values = [];
  let value = "";
  let quote = "";
  for (const character of source) {
    if (quote) {
      value += character;
      if (character === quote) quote = "";
    } else if (character === "'" || character === '"') {
      quote = character;
      value += character;
    } else if (character === separator) {
      values.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }
  if (quote) throw new Error("Close the quote before running your code.");
  if (value.trim()) values.push(value.trim());
  return values;
}

function readValue(expression, variables, language) {
  const value = expression.trim();
  if (/^(["']).*\1$/.test(value)) return value.slice(1, -1);
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if (language === "JavaScript" && ["true", "false"].includes(value)) return value === "true";
  if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(value) && Object.hasOwn(variables, value)) {
    return variables[value];
  }
  const parts = splitArguments(value, "+");
  if (parts.length > 1) {
    return parts.map(part => readValue(part, variables, language)).reduce((left, right) => {
      if (typeof left === "number" && typeof right === "number") return left + right;
      return String(left) + String(right);
    });
  }
  throw new Error(`I don't recognize "${value}" yet. Try a variable, number, or quoted word.`);
}

export function runJavaScriptPractice(source) {
  const variables = {};
  const output = [];
  const lines = source.split("\n").map(line => line.trim()).filter(line => line && !line.startsWith("//"));
  for (const line of lines) {
    const declaration = line.match(/^(?:let|const|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(.+?);?$/);
    if (declaration) {
      variables[declaration[1]] = readValue(declaration[2].replace(/;$/, ""), variables, "JavaScript");
      continue;
    }
    const increment = line.match(/^([A-Za-z_$][\w$]*)\s*\+=\s*(-?\d+(?:\.\d+)?)\s*;?$/);
    if (increment && typeof variables[increment[1]] === "number") {
      variables[increment[1]] += Number(increment[2]);
      continue;
    }
    const log = line.match(/^console\.log\((.*)\);?$/);
    if (log) {
      output.push(splitArguments(log[1]).map(item => readValue(item, variables, "JavaScript")).join(" "));
      continue;
    }
    throw new Error(`This practice runner supports variables, simple number updates, and console.log(). Check this line: ${line}`);
  }
  return output.length ? output.join("\n") : "Program finished with no console output.";
}

export function runPythonPractice(source) {
  const variables = {};
  const output = [];
  const lines = source.split("\n").map(line => line.trim()).filter(line => line && !line.startsWith("#"));
  for (const line of lines) {
    const assignment = line.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
    if (assignment) {
      variables[assignment[1]] = readValue(assignment[2], variables, "Python");
      continue;
    }
    const update = line.match(/^([A-Za-z_]\w*)\s*\+=\s*(-?\d+(?:\.\d+)?)$/);
    if (update && typeof variables[update[1]] === "number") {
      variables[update[1]] += Number(update[2]);
      continue;
    }
    const print = line.match(/^print\((.*)\)$/);
    if (print) {
      output.push(splitArguments(print[1]).map(item => readValue(item, variables, "Python")).join(" "));
      continue;
    }
    throw new Error(`This practice runner supports variables, simple number updates, and print(). Check this line: ${line}`);
  }
  return output.length ? output.join("\n") : "Program finished with no printed output.";
}

export function runSqlPractice(source) {
  const match = source.match(/^\s*SELECT\s+([\w*,\s]+?)\s+FROM\s+students(?:\s*;\s*)?$/i);
  if (!match) throw new Error("Try a beginner query such as: SELECT name FROM students;");
  const columns = match[1].trim() === "*" ? ["name", "score"] : match[1].split(",").map(value => value.trim().toLowerCase());
  if (columns.some(column => !["name", "score"].includes(column))) {
    throw new Error("For this beginner exercise, select name, score, or * from students.");
  }
  const students = [
    { name: "Avery", score: 92 },
    { name: "Jordan", score: 85 },
    { name: "Sam", score: 97 }
  ];
  return [
    columns.join(" | "),
    ...students.map(student => columns.map(column => String(student[column])).join(" | "))
  ].join("\n");
}

if (typeof window !== "undefined") {
  window.CodeUpSandboxEngines = { runJavaScriptPractice, runPythonPractice, runSqlPractice };
}
