/*
  sandbox-engines.js: small, safe practice versions of JavaScript, Python and SQL.

  The learner's code is never handed to eval() or to the browser. Instead, each
  engine works the way a real language does, in three stages:

    1. Tokenize  split the text into words, numbers and symbols
    2. Parse     arrange those tokens into a tree of instructions
    3. Run       walk through the tree, one instruction at a time

  Because we run the tree ourselves, we can also record every step. That is what
  powers the "Step through" button: it replays which line ran and what every
  variable held at that moment.

  JavaScript and Python have their own tokenizer and parser, but they share the
  same runner. SQL has its own small engine at the end of the file.
*/

const MAX_STEPS = 20_000;    // Stops loops that never end.
const MAX_TRACE = 400;       // The most steps that "Step through" will replay.
const MAX_DEPTH = 150;       // Stops functions that call themselves forever.
const MAX_SIZE = 20_000;     // The longest text or list a program can build.
const SUPPORTED = {
  JavaScript: "This practice runner supports variables, if/else, loops, functions, arrays, objects, and console.log().",
  Python: "This practice runner supports variables, if/elif/else, loops, functions, lists, dictionaries, and print()."
};

// A mistake in the learner's code, with the line it happened on.
class CodeError extends Error {
  constructor(message, line) {
    super(line ? `Line ${line}: ${message}` : message);
    this.line = line || null;
  }
}

// Python tells 6 and 6.0 apart, but JavaScript does not. This marks the decimals.
class PyFloat { constructor(value) { this.value = value; } }

/* ==================== 1. Tokenizers ==================== */

const JS_SYMBOLS = ["===", "!==", "**=", "...", "=>", "==", "!=", "<=", ">=", "&&", "||", "??", "+=", "-=", "*=", "/=", "%=", "++", "--", "**",
  "+", "-", "*", "/", "%", "=", "<", ">", "!", "?", ":", ",", ".", ";", "(", ")", "{", "}", "[", "]"];
const PY_SYMBOLS = ["**=", "//=", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "**", "//",
  "+", "-", "*", "/", "%", "=", "<", ">", ":", ",", ".", ";", "(", ")", "{", "}", "[", "]"];

const ESCAPES = { n: "\n", t: "\t", "0": "\0" };

// Reads quoted text that starts at `start`. Returns the text and where it ended.
function readString(source, start, line) {
  const quote = source[start];
  let text = "";
  for (let i = start + 1; i < source.length; i += 1) {
    if (source[i] === "\\") { i += 1; text += ESCAPES[source[i]] ?? source[i]; continue; }
    if (source[i] === quote) return { text, end: i + 1 };
    if (source[i] === "\n") break;
    text += source[i];
  }
  throw new CodeError(`This text is missing its closing ${quote} quote.`, line);
}

// Splits `Hi ${name}` or f"Hi {name}" into plain text and pieces of code.
function readTemplate(source, start, line, quote, opener) {
  const parts = [];
  let text = "";
  let i = start;
  while (i < source.length) {
    if (source[i] === "\\") { text += ESCAPES[source[i + 1]] ?? source[i + 1]; i += 2; continue; }
    if (source[i] === quote) { parts.push({ text }); return { parts, end: i + 1 }; }
    if (source.startsWith(opener, i)) {
      let depth = 1;
      let end = i + opener.length;
      while (end < source.length && depth > 0) {
        if (source[end] === "{") depth += 1;
        if (source[end] === "}") depth -= 1;
        end += 1;
      }
      if (depth > 0) throw new CodeError("A { is missing its closing }.", line);
      parts.push({ text }, { code: source.slice(i + opener.length, end - 1) });
      text = "";
      i = end;
      continue;
    }
    if (quote !== "`" && source[i] === "\n") break;
    text += source[i];
    i += 1;
  }
  throw new CodeError(`This text is missing its closing ${quote}.`, line);
}

// Reads one number, word, or symbol. Both languages share this part.
function readBasicToken(source, i, line, symbols) {
  const number = source.slice(i).match(/^(\d+(?:\.\d+)?|\.\d+)/);
  if (number) return { type: "number", value: Number(number[0]), float: number[0].includes("."), line, end: i + number[0].length };
  const word = source.slice(i, i + 200).match(/^[A-Za-z_$][\w$]*/);
  if (word) return { type: "word", value: word[0], line, end: i + word[0].length };
  const symbol = symbols.find(item => source.startsWith(item, i));
  if (symbol) return { type: "symbol", value: symbol, line, end: i + symbol.length };
  throw new CodeError(`I don't recognize the character "${source[i]}".`, line);
}

function tokenizeJavaScript(source, firstLine = 1) {
  const tokens = [];
  let line = firstLine;
  let i = 0;
  while (i < source.length) {
    const character = source[i];
    if (character === "\n") { line += 1; i += 1; continue; }
    if (/\s/.test(character)) { i += 1; continue; }
    if (source.startsWith("//", i)) { while (i < source.length && source[i] !== "\n") i += 1; continue; }
    if (source.startsWith("/*", i)) {
      const end = source.indexOf("*/", i + 2);
      if (end < 0) throw new CodeError("This comment is missing its closing */.", line);
      line += source.slice(i, end).split("\n").length - 1;
      i = end + 2;
      continue;
    }
    if (character === '"' || character === "'") {
      const { text, end } = readString(source, i, line);
      tokens.push({ type: "string", value: text, line });
      i = end;
      continue;
    }
    if (character === "`") {
      const { parts, end } = readTemplate(source, i + 1, line, "`", "${");
      tokens.push({ type: "template", parts, line });
      line += source.slice(i, end).split("\n").length - 1;
      i = end;
      continue;
    }
    const token = readBasicToken(source, i, line, JS_SYMBOLS);
    tokens.push(token);
    i = token.end;
  }
  tokens.push({ type: "end", value: "the end of your code", line });
  return tokens;
}

// Python uses spaces to show what belongs together, so this also emits
// "newline", "indent" and "dedent" tokens.
function tokenizePython(source, firstLine = 1, isExpression = false) {
  const tokens = [];
  const indents = [0];
  let line = firstLine;
  let i = 0;
  let depth = 0; // Inside brackets, line breaks do not matter.
  let atLineStart = !isExpression;
  while (i < source.length) {
    if (atLineStart) {
      const spaces = source.slice(i).match(/^[ \t]*/)[0];
      const next = source[i + spaces.length];
      i += spaces.length;
      if (next === undefined) break;
      if (next === "\n") { i += 1; line += 1; continue; }
      if (next === "#") { while (i < source.length && source[i] !== "\n") i += 1; continue; }
      const width = spaces.replace(/\t/g, "    ").length;
      if (width > indents.at(-1)) { indents.push(width); tokens.push({ type: "indent", value: "extra spaces", line }); }
      while (width < indents.at(-1)) { indents.pop(); tokens.push({ type: "dedent", value: "the end of a block", line }); }
      if (width !== indents.at(-1)) throw new CodeError("These spaces do not line up with the lines above.", line);
      atLineStart = false;
    }
    const character = source[i];
    if (character === "\n") {
      if (depth === 0 && !isExpression) { tokens.push({ type: "newline", value: "the end of the line", line }); atLineStart = true; }
      line += 1; i += 1; continue;
    }
    if (/\s/.test(character)) { i += 1; continue; }
    if (character === "#") { while (i < source.length && source[i] !== "\n") i += 1; continue; }
    if (/[fF]/.test(character) && /["']/.test(source[i + 1] || "")) {
      const { parts, end } = readTemplate(source, i + 2, line, source[i + 1], "{");
      tokens.push({ type: "template", parts, line });
      i = end;
      continue;
    }
    if (character === '"' || character === "'") {
      const { text, end } = readString(source, i, line);
      tokens.push({ type: "string", value: text, line });
      i = end;
      continue;
    }
    const token = readBasicToken(source, i, line, PY_SYMBOLS);
    if ("([{".includes(token.value)) depth += 1;
    if (")]}".includes(token.value)) depth -= 1;
    tokens.push(token);
    i = token.end;
  }
  if (!isExpression) {
    tokens.push({ type: "newline", value: "the end of the line", line });
    while (indents.length > 1) { indents.pop(); tokens.push({ type: "dedent", value: "the end of a block", line }); }
  }
  tokens.push({ type: "end", value: "the end of your code", line });
  return tokens;
}

/* ==================== 2. Parsers ==================== */

// Tools that both parsers use to look at the tokens one by one.
class Parser {
  constructor(tokens, language, depth = 0) { this.tokens = tokens; this.position = 0; this.language = language; this.depth = depth; }
  get token() { return this.tokens[this.position]; }
  peek(offset = 1) { return this.tokens[Math.min(this.position + offset, this.tokens.length - 1)]; }
  is(value) { return (this.token.type === "symbol" || this.token.type === "word") && this.token.value === value; }
  take(value) { if (!this.is(value)) return false; this.position += 1; return true; }
  need(value, reason = "") {
    if (this.take(value)) return;
    throw new CodeError(`I expected "${value}"${reason} but found ${this.describe()}.`, this.token.line);
  }
  needWord(reason) {
    if (this.token.type !== "word") throw new CodeError(`I expected ${reason} but found ${this.describe()}.`, this.token.line);
    return this.tokens[this.position++].value;
  }
  describe() {
    const { type, value } = this.token;
    return type === "symbol" || type === "word" || type === "number" || type === "string" ? `"${value}"` : value || "some text";
  }
  // Stops code nested so deeply that it could crash the page.
  nested(callback) {
    this.depth += 1;
    if (this.depth > 60) throw new CodeError("This code is nested too deeply for the practice runner.", this.token.line);
    const result = callback();
    this.depth -= 1;
    return result;
  }
  template(token) {
    return {
      kind: "template", line: token.line,
      parts: token.parts.map(part => {
        if (part.text !== undefined) return part.text;
        if (this.language === "Python") {
          const format = part.code.match(/^(.*):(\.\d+f|,)$/);
          const tokens = tokenizePython(format ? format[1] : part.code, token.line, true);
          return { expression: new PythonParser(tokens, "Python", this.depth + 1).wholeExpression(), format: format?.[2] };
        }
        return { expression: new JavaScriptParser(tokenizeJavaScript(part.code, token.line), "JavaScript", this.depth + 1).wholeExpression() };
      })
    };
  }
  wholeExpression() {
    const node = this.nested(() => this.expression());
    if (this.token.type !== "end") throw new CodeError(`I did not expect ${this.describe()} here.`, this.token.line);
    return node;
  }
  // Handles a + b * c by giving stronger symbols a higher number.
  binary(minimum, table, next) {
    let left = next();
    while (true) {
      const operator = this.token.type === "symbol" || this.token.type === "word" ? this.token.value : null;
      const strength = operator && Object.hasOwn(table, operator) ? table[operator] : 0;
      if (!strength || strength < minimum) return left;
      const { line } = this.token;
      this.position += 1;
      // Powers group from the right: 2 ** 3 ** 2 is 2 ** (3 ** 2).
      const right = this.binary(operator === "**" ? strength : strength + 1, table, next);
      left = { kind: ["&&", "||", "??"].includes(operator) ? "logic" : "binary", operator, left, right, line };
    }
  }
}

const JS_STRENGTH = { "??": 1, "||": 1, "&&": 2, "==": 3, "!=": 3, "===": 3, "!==": 3, "<": 4, ">": 4, "<=": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6, "**": 7 };
const JS_NOT_SUPPORTED = new Set(["class", "import", "export", "async", "await", "try", "throw", "switch", "do", "new", "delete", "with", "yield"]);

class JavaScriptParser extends Parser {
  program() {
    const body = [];
    while (this.token.type !== "end") body.push(this.statement());
    return body;
  }
  block() {
    this.need("{");
    const body = [];
    while (!this.is("}")) {
      if (this.token.type === "end") throw new CodeError("A { is missing its closing }.", this.token.line);
      body.push(this.statement());
    }
    this.need("}");
    return body;
  }
  blockOrStatement() { return this.is("{") ? this.block() : [this.statement()]; }
  statement() { return this.nested(() => this.readStatement()); }
  readStatement() {
    const { line, value, type } = this.token;
    if (this.take(";")) return { kind: "empty", line };
    if (type === "word") {
      if (JS_NOT_SUPPORTED.has(value)) throw new CodeError(`"${value}" is not part of this practice runner yet. ${SUPPORTED.JavaScript}`, line);
      if (value === "let" || value === "const" || value === "var") { const node = this.declaration(); this.take(";"); return node; }
      if (value === "function" && this.peek().type === "word") {
        this.position += 1;
        const name = this.needWord("a function name");
        return { kind: "function", name, parameters: this.parameters(), body: this.block(), line };
      }
      if (this.take("if")) {
        this.need("(", " after if");
        const test = this.expression();
        this.need(")");
        const then = this.blockOrStatement();
        return { kind: "if", test, then, otherwise: this.take("else") ? this.blockOrStatement() : null, line };
      }
      if (this.take("while")) {
        this.need("(", " after while");
        const test = this.expression();
        this.need(")");
        return { kind: "while", test, body: this.blockOrStatement(), line };
      }
      if (this.take("for")) return this.forLoop(line);
      if (this.take("return")) {
        const empty = this.is(";") || this.is("}") || this.token.type === "end" || this.token.line !== line;
        const node = { kind: "return", value: empty ? null : this.expression(), line };
        this.take(";");
        return node;
      }
      if (this.take("break")) { this.take(";"); return { kind: "break", line }; }
      if (this.take("continue")) { this.take(";"); return { kind: "continue", line }; }
    }
    if (this.is("{")) return { kind: "block", body: this.block(), line };
    const expression = this.expression();
    if (!this.take(";") && this.token.type !== "end" && !this.is("}") && this.token.line === line) {
      throw new CodeError(`I did not expect ${this.describe()} here. Is a symbol missing before it?`, this.token.line);
    }
    return { kind: "expression", expression, line };
  }
  declaration() {
    const { line, value: keyword } = this.token;
    this.position += 1;
    const items = [];
    do {
      const name = this.needWord("a variable name");
      const value = this.take("=") ? this.expression() : null;
      if (keyword === "const" && !value && !this.is("of")) throw new CodeError(`const ${name} needs a starting value.`, line);
      items.push({ name, value });
    } while (this.take(","));
    return { kind: "declare", constant: keyword === "const", keyword, items, line };
  }
  forLoop(line) {
    this.need("(", " after for");
    if (["let", "const", "var"].includes(this.token.value) && this.peek(2).value === "of") {
      this.position += 1;
      const target = { kind: "name", name: this.needWord("a variable name"), line };
      this.need("of");
      const list = this.expression();
      this.need(")");
      return { kind: "each", target, list, body: this.blockOrStatement(), line };
    }
    let start = null;
    if (!this.is(";")) start = ["let", "const", "var"].includes(this.token.value) ? this.declaration() : { kind: "expression", expression: this.expression(), line };
    this.need(";");
    const test = this.is(";") ? null : this.expression();
    this.need(";");
    const update = this.is(")") ? null : this.expression();
    this.need(")");
    return { kind: "for", start, test, update, body: this.blockOrStatement(), line };
  }
  parameters() {
    this.need("(");
    const names = [];
    while (!this.is(")")) {
      const name = this.needWord("a parameter name");
      names.push({ name, fallback: this.take("=") ? this.expression() : null });
      if (!this.take(",")) break;
    }
    this.need(")");
    return names;
  }
  // Looks ahead to see whether "(" begins an arrow function such as (a, b) => a + b.
  startsArrow() {
    if (this.token.type === "word") return this.peek().type === "symbol" && this.peek().value === "=>";
    if (!this.is("(")) return false;
    let depth = 0;
    for (let i = this.position; i < this.tokens.length; i += 1) {
      const { type, value } = this.tokens[i];
      if (type !== "symbol") continue;
      if (value === "(") depth += 1;
      if (value === ")") { depth -= 1; if (depth === 0) return this.tokens[i + 1]?.type === "symbol" && this.tokens[i + 1].value === "=>"; }
    }
    return false;
  }
  arrow() {
    const { line } = this.token;
    const parameters = this.token.type === "word" ? [{ name: this.needWord("a name"), fallback: null }] : this.parameters();
    this.need("=>");
    const body = this.is("{") ? this.block() : [{ kind: "return", value: this.expression(), line: this.token.line, quiet: true }];
    return { kind: "lambda", parameters, body, line };
  }
  expression() { return this.nested(() => this.readExpression()); }
  readExpression() {
    if (this.startsArrow()) return this.arrow();
    const { line } = this.token;
    const left = this.binary(1, JS_STRENGTH, () => this.unary());
    if (this.take("?")) {
      const then = this.expression();
      this.need(":");
      return { kind: "choose", test: left, then, otherwise: this.expression(), line };
    }
    const operator = this.token.type === "symbol" ? this.token.value : "";
    if (["=", "+=", "-=", "*=", "/=", "%=", "**="].includes(operator)) {
      if (!["name", "index", "member"].includes(left.kind)) throw new CodeError("Only a variable can go on the left of =. To compare two values, use ===.", line);
      this.position += 1;
      return { kind: "assign", target: left, operator: operator.slice(0, -1), value: this.expression(), line };
    }
    return left;
  }
  unary() {
    const { line } = this.token;
    for (const operator of ["!", "-", "+", "typeof"]) if (this.take(operator)) return { kind: "unary", operator, value: this.nested(() => this.unary()), line };
    for (const operator of ["++", "--"]) if (this.take(operator)) return { kind: "step", operator, target: this.unary(), before: true, line };
    let node = this.primary();
    while (true) {
      const here = this.token.line;
      if (this.take(".")) node = { kind: "member", object: node, name: this.needWord("a property name"), line: here };
      else if (this.take("[")) { const index = this.expression(); this.need("]"); node = { kind: "index", object: node, index, line: here }; }
      else if (this.is("(")) node = { kind: "call", callee: node, values: this.list("(", ")"), line: here };
      else if (this.is("++") || this.is("--")) { node = { kind: "step", operator: this.token.value, target: node, before: false, line: here }; this.position += 1; }
      else return node;
    }
  }
  list(open, close) {
    this.need(open);
    const items = [];
    while (!this.is(close)) {
      if (this.take("...")) items.push({ kind: "spread", value: this.expression(), line: this.token.line });
      else items.push(this.expression());
      if (!this.take(",")) break;
    }
    this.need(close);
    return items;
  }
  primary() {
    const { token } = this;
    const { line } = token;
    if (["number", "string"].includes(token.type)) { this.position += 1; return { kind: "value", value: token.value, line }; }
    if (token.type === "template") { this.position += 1; return this.template(token); }
    if (this.is("(")) { this.position += 1; const node = this.expression(); this.need(")"); return node; }
    if (this.is("[")) return { kind: "list", items: this.list("[", "]"), line };
    if (this.is("{")) return this.object(line);
    if (token.type === "word") {
      if (JS_NOT_SUPPORTED.has(token.value)) throw new CodeError(`"${token.value}" is not part of this practice runner yet. ${SUPPORTED.JavaScript}`, line);
      this.position += 1;
      const constants = { true: true, false: false, null: null, undefined };
      if (Object.hasOwn(constants, token.value)) return { kind: "value", value: constants[token.value], line };
      if (token.value === "function") {
        if (this.token.type === "word") this.position += 1;
        return { kind: "lambda", parameters: this.parameters(), body: this.block(), line };
      }
      return { kind: "name", name: token.value, line };
    }
    throw new CodeError(`I did not expect ${this.describe()} here.`, line);
  }
  object(line) {
    this.need("{");
    const entries = [];
    while (!this.is("}")) {
      if (this.take("...")) entries.push({ spread: this.expression() });
      else {
        const key = this.token;
        if (!["word", "string", "number"].includes(key.type)) throw new CodeError(`I expected a property name but found ${this.describe()}.`, key.line);
        this.position += 1;
        const value = this.take(":") ? this.expression() : { kind: "name", name: key.value, line: key.line };
        entries.push({ key: { kind: "value", value: String(key.value) }, value });
      }
      if (!this.take(",")) break;
    }
    this.need("}");
    return { kind: "object", entries, line };
  }
}

const PY_STRENGTH = { "+": 5, "-": 5, "*": 6, "/": 6, "//": 6, "%": 6 };
const PY_COMPARE = ["==", "!=", "<", ">", "<=", ">=", "in", "is"];
const PY_NOT_SUPPORTED = new Set(["class", "import", "from", "try", "except", "with", "raise", "async", "await", "yield", "global", "nonlocal", "del", "assert"]);

class PythonParser extends Parser {
  program() {
    const body = [];
    while (this.token.type !== "end") {
      if (this.token.type === "indent") throw new CodeError("This line has extra spaces in front of it.", this.token.line);
      body.push(...this.statement());
    }
    return body;
  }
  endOfLine() {
    if (this.take(";")) return;
    if (this.token.type !== "newline") throw new CodeError(`I did not expect ${this.describe()} here.`, this.token.line);
    this.position += 1;
  }
  block(after) {
    this.need(":", ` after ${after}`);
    if (this.token.type !== "newline") return this.statement(); // if ready: print("Go")
    this.position += 1;
    if (this.token.type !== "indent") throw new CodeError(`The code inside ${after} needs 4 spaces in front of it.`, this.token.line);
    this.position += 1;
    const body = [];
    while (this.token.type !== "dedent" && this.token.type !== "end") body.push(...this.statement());
    if (this.token.type === "dedent") this.position += 1;
    return body;
  }
  statement() { return this.nested(() => this.readStatement()); }
  readStatement() {
    const { line, value, type } = this.token;
    if (type === "indent") throw new CodeError("This line has extra spaces in front of it.", line);
    if (type === "word") {
      if (PY_NOT_SUPPORTED.has(value)) throw new CodeError(`"${value}" is not part of this practice runner yet. ${SUPPORTED.Python}`, line);
      if (value === "if") { this.position += 1; return [this.ifStatement(line)]; }
      if (value === "else" || value === "elif") throw new CodeError(`This ${value} does not line up with an if above it.`, line);
      if (this.take("while")) { const test = this.expression(); return [{ kind: "while", test, body: this.block("while"), line }]; }
      if (this.take("for")) {
        const target = this.targets();
        this.need("in", " in this for loop");
        const list = this.expressionList();
        return [{ kind: "each", target, list, body: this.block("for"), line }];
      }
      if (this.take("def")) {
        const name = this.needWord("a function name");
        return [{ kind: "function", name, parameters: this.parameters(), body: this.block("def"), line }];
      }
      if (this.take("return")) {
        const node = { kind: "return", value: this.token.type === "newline" ? null : this.expressionList(), line };
        this.endOfLine();
        return [node];
      }
      for (const word of ["break", "continue", "pass"]) if (this.take(word)) { this.endOfLine(); return [{ kind: word === "pass" ? "empty" : word, line }]; }
    }
    const left = this.expressionList();
    const operator = this.token.type === "symbol" ? this.token.value : "";
    let node = { kind: "expression", expression: left, line };
    if (["=", "+=", "-=", "*=", "/=", "//=", "%=", "**="].includes(operator)) {
      const targets = left.kind === "list" ? left.items : [left];
      if (!targets.every(item => ["name", "index"].includes(item.kind))) throw new CodeError("Only a variable can go on the left of =. To compare two values, use ==.", line);
      this.position += 1;
      node = { kind: "expression", expression: { kind: "assign", target: left, operator: operator.slice(0, -1), value: this.expressionList(), line }, line };
    }
    if (this.is("=")) throw new CodeError("Set one variable per line in this practice runner.", line);
    this.endOfLine();
    return [node];
  }
  ifStatement(line) {
    const test = this.expression();
    if (this.is("=")) throw new CodeError("Use == to compare two values. A single = stores a value.", line);
    const then = this.block("if");
    let otherwise = null;
    const next = this.token.line;
    if (this.take("elif")) otherwise = [this.ifStatement(next)];
    else if (this.take("else")) otherwise = this.block("else");
    return { kind: "if", test, then, otherwise, line };
  }
  targets() {
    const { line } = this.token;
    const items = [];
    do items.push({ kind: "name", name: this.needWord("a variable name"), line }); while (this.take(","));
    return items.length === 1 ? items[0] : { kind: "list", items, line };
  }
  parameters() {
    this.need("(");
    const names = [];
    while (!this.is(")")) {
      const name = this.needWord("a parameter name");
      names.push({ name, fallback: this.take("=") ? this.expression() : null });
      if (!this.take(",")) break;
    }
    this.need(")");
    return names;
  }
  expressionList() {
    const first = this.expression();
    if (!this.is(",")) return first;
    const items = [first];
    while (this.take(",")) items.push(this.expression());
    return { kind: "list", items, line: first.line };
  }
  expression() { return this.nested(() => this.readExpression()); }
  readExpression() {
    const { line } = this.token;
    const value = this.either();
    if (!this.take("if")) return value;
    const test = this.either();
    this.need("else");
    return { kind: "choose", test, then: value, otherwise: this.expression(), line };
  }
  either() {
    let left = this.both();
    while (this.is("or")) { const { line } = this.token; this.position += 1; left = { kind: "logic", operator: "||", left, right: this.both(), line }; }
    return left;
  }
  both() {
    let left = this.not();
    while (this.is("and")) { const { line } = this.token; this.position += 1; left = { kind: "logic", operator: "&&", left, right: this.not(), line }; }
    return left;
  }
  not() {
    const { line } = this.token;
    if (this.take("not")) return { kind: "unary", operator: "!", value: this.nested(() => this.not()), line };
    return this.comparison();
  }
  comparison() {
    let left = this.binary(5, PY_STRENGTH, () => this.unary());
    let result = null;
    while (PY_COMPARE.includes(this.token.value) && ["symbol", "word"].includes(this.token.type) || (this.is("not") && this.peek().value === "in")) {
      const { line } = this.token;
      const negative = this.take("not");
      let operator = this.token.value;
      this.position += 1;
      if (operator === "is") operator = this.take("not") ? "!=" : "==";
      const right = this.binary(5, PY_STRENGTH, () => this.unary());
      let part = { kind: "binary", operator, left, right, line };
      if (negative) part = { kind: "unary", operator: "!", value: part, line };
      result = result ? { kind: "logic", operator: "&&", left: result, right: part, line } : part;
      left = right; // Python allows 1 < x < 10.
    }
    return result || left;
  }
  unary() {
    const { line } = this.token;
    for (const operator of ["-", "+"]) if (this.take(operator)) return { kind: "unary", operator, value: this.nested(() => this.unary()), line };
    const base = this.postfix();
    if (this.take("**")) return { kind: "binary", operator: "**", left: base, right: this.nested(() => this.unary()), line };
    return base;
  }
  postfix() {
    let node = this.primary();
    while (true) {
      const { line } = this.token;
      if (this.take(".")) node = { kind: "member", object: node, name: this.needWord("a method name"), line };
      else if (this.take("[")) node = this.subscript(node, line);
      else if (this.take("(")) {
        const values = [];
        const named = {};
        while (!this.is(")")) {
          if (this.token.type === "word" && this.peek().type === "symbol" && this.peek().value === "=") {
            const name = this.needWord("a name");
            this.position += 1;
            named[name] = this.expression();
          } else values.push(this.comprehension(this.expression()));
          if (!this.take(",")) break;
        }
        this.need(")");
        node = { kind: "call", callee: node, values, named, line };
      } else return node;
    }
  }
  subscript(object, line) {
    const start = this.is(":") ? null : this.expression();
    if (!this.take(":")) { this.need("]"); return { kind: "index", object, index: start, line }; }
    const end = this.is("]") || this.is(":") ? null : this.expression();
    const step = this.take(":") && !this.is("]") ? this.expression() : null;
    this.need("]");
    return { kind: "slice", object, start, end, step, line };
  }
  // Turns [n * 2 for n in numbers if n > 1] into a small loop.
  comprehension(value) {
    const { line } = this.token;
    if (!this.take("for")) return value;
    const target = this.targets();
    this.need("in");
    const list = this.either();
    return { kind: "comprehension", value, target, list, test: this.take("if") ? this.either() : null, line };
  }
  primary() {
    const { token } = this;
    const { line } = token;
    this.position += 1;
    if (token.type === "number") return { kind: "value", value: token.float ? new PyFloat(token.value) : token.value, line };
    if (token.type === "string") return { kind: "value", value: token.value, line };
    if (token.type === "template") return this.template(token);
    if (token.type === "symbol" && token.value === "(") {
      if (this.take(")")) return { kind: "list", items: [], line };
      const node = this.comprehension(this.expressionList());
      this.need(")");
      return node;
    }
    if (token.type === "symbol" && token.value === "[") {
      const items = [];
      while (!this.is("]")) {
        const item = this.comprehension(this.expression());
        if (item.kind === "comprehension" && items.length === 0) { this.need("]"); return item; }
        items.push(item);
        if (!this.take(",")) break;
      }
      this.need("]");
      return { kind: "list", items, line };
    }
    if (token.type === "symbol" && token.value === "{") {
      const entries = [];
      while (!this.is("}")) {
        const key = this.expression();
        this.need(":", " between a key and its value");
        entries.push({ key, value: this.expression() });
        if (!this.take(",")) break;
      }
      this.need("}");
      return { kind: "object", entries, line };
    }
    if (token.type === "word") {
      if (PY_NOT_SUPPORTED.has(token.value) || token.value === "lambda") throw new CodeError(`"${token.value}" is not part of this practice runner yet. ${SUPPORTED.Python}`, line);
      const constants = { True: true, False: false, None: null };
      if (Object.hasOwn(constants, token.value)) return { kind: "value", value: constants[token.value], line };
      if (token.value === "true" || token.value === "false") throw new CodeError(`Python writes this with a capital letter: ${token.value === "true" ? "True" : "False"}.`, line);
      return { kind: "name", name: token.value, line };
    }
    this.position -= 1;
    throw new CodeError(`I did not expect ${this.describe()} here.`, line);
  }
}

/* ==================== 3. The runner ==================== */

// A set of variables. Each function call gets a new one, linked to the one outside it.
class Scope {
  constructor(parent = null) { this.parent = parent; this.values = new Map(); this.constants = new Set(); }
  find(name) { for (let scope = this; scope; scope = scope.parent) if (scope.values.has(name)) return scope; return null; }
}

const isList = value => Array.isArray(value);
const isObject = value => value !== null && typeof value === "object" && Object.getPrototypeOf(value) === null;
const isFunction = value => value !== null && typeof value === "object" && Boolean(value.callable);
const native = callable => ({ callable });
const unwrap = value => (value instanceof PyFloat ? value.value : value);

// Counts the edits between two words, to suggest "score" for "socre".
function closestName(name, choices) {
  let best = null;
  let bestDistance = 3;
  for (const choice of choices) {
    let row = Array.from({ length: choice.length + 1 }, (_, i) => i);
    for (let i = 1; i <= name.length; i += 1) {
      const next = [i];
      for (let j = 1; j <= choice.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (name[i - 1] === choice[j - 1] ? 0 : 1));
      row = next;
    }
    if (row[choice.length] < bestDistance && row[choice.length] < choice.length) { best = choice; bestDistance = row[choice.length]; }
  }
  return best;
}

class Runner {
  constructor(language, { trace = false, inputs = [] } = {}) {
    this.language = language;
    this.python = language === "Python";
    this.output = [];
    this.trace = trace ? [] : null;
    this.inputs = [...inputs];
    this.steps = 0;
    this.depth = 0;
    this.builtins = new Scope();
    this.globals = new Scope(this.builtins);
    const library = this.python ? this.pythonLibrary() : this.javaScriptLibrary();
    for (const [name, value] of Object.entries(library)) this.builtins.values.set(name, value);
  }

  /* ---------- Showing values as text ---------- */

  show(value, nested = false, depth = 0) {
    if (depth > 5) return "...";
    if (value instanceof PyFloat) return Number.isInteger(value.value) ? value.value.toFixed(1) : String(value.value);
    if (typeof value === "string") {
      if (!nested) return value;
      return this.python ? `'${value}'` : JSON.stringify(value);
    }
    if (this.python && typeof value === "boolean") return value ? "True" : "False";
    if (value === null || value === undefined) return this.python ? "None" : String(value);
    if (isList(value)) return `[${value.map(item => this.show(item, true, depth + 1)).join(", ")}]`;
    if (isFunction(value)) return "function";
    if (isObject(value)) {
      const entries = Object.keys(value).map(key => `${this.python ? this.show(key, true) : key}: ${this.show(value[key], true, depth + 1)}`);
      return `{${entries.join(", ")}}`;
    }
    return String(value);
  }
  print(text) {
    this.output.push(this.limit(text));
    if (this.output.length > 500) throw new CodeError("That is a lot of output! The practice runner stops after 500 lines.");
  }
  limit(value) {
    if ((typeof value === "string" || isList(value)) && value.length > MAX_SIZE) throw new CodeError("This program built something too large for the practice runner.");
    return value;
  }

  /* ---------- Names that exist before the program starts ---------- */

  javaScriptLibrary() {
    const group = entries => Object.assign(Object.create(null), entries);
    const math = {};
    for (const name of ["round", "floor", "ceil", "abs", "max", "min", "sqrt", "pow", "random", "trunc"]) math[name] = native((...values) => Math[name](...values.map(Number)));
    const log = native((...values) => { this.print(values.map(value => this.show(value)).join(" ")); });
    // A pretend webpage, so that lessons about clicks can run safely.
    const elements = Object.create(null);
    const element = name => {
      if (elements[name]) return elements[name];
      const listeners = [];
      elements[name] = group({
        textContent: name,
        addEventListener: native((type, listener) => { if (type === "click") listeners.push(listener); }),
        click: native(() => { listeners.forEach(listener => this.call(listener, [group({ type: "click" })])); })
      });
      return elements[name];
    };
    return {
      console: group({ log, error: log, warn: log, info: log }),
      Math: group({ ...math, PI: Math.PI }),
      Number: native(value => Number(value)),
      String: native((value = "") => this.show(value)),
      Boolean: native(value => Boolean(value)),
      parseInt: native(value => parseInt(value, 10)),
      parseFloat: native(value => parseFloat(value)),
      Object: group({
        keys: native(object => Object.keys(object)),
        values: native(object => Object.values(object)),
        entries: native(object => Object.entries(object))
      }),
      Array: group({ isArray: native(value => isList(value)) }),
      document: group({
        querySelector: native(name => element(name)),
        getElementById: native(name => element(`#${name}`))
      })
    };
  }
  pythonLibrary() {
    const list = value => {
      if (isList(value)) return value;
      if (typeof value === "string") return [...value];
      if (isObject(value)) return Object.keys(value);
      throw new CodeError(`I cannot loop over ${this.show(value, true)}.`);
    };
    const number = (value, whole) => {
      const raw = unwrap(value);
      const parsed = typeof raw === "string" ? (raw.trim() === "" ? NaN : Number(raw)) : Number(raw);
      if (Number.isNaN(parsed) || (whole && typeof raw === "string" && !/^\s*[-+]?\d+\s*$/.test(raw))) throw new CodeError(`${whole ? "int" : "float"}() cannot turn ${this.show(value, true)} into a number.`);
      return whole ? Math.trunc(parsed) : new PyFloat(parsed);
    };
    const pick = compare => (...values) => {
      const items = values.length === 1 ? list(values[0]) : values;
      if (!items.length) throw new CodeError("There is nothing here to compare.");
      return items.reduce((best, item) => (compare(unwrap(item), unwrap(best)) ? item : best));
    };
    return {
      print: native((...values) => { this.print(values.map(value => this.show(value)).join(" ")); return null; }),
      input: native((prompt = "") => {
        const answer = this.inputs.length ? this.inputs.shift() : "14";
        this.print(`${this.show(prompt)}${answer}`);
        return String(answer);
      }),
      int: native((value = 0) => number(value, true)),
      float: native((value = 0) => number(value, false)),
      str: native((value = "") => this.show(value)),
      bool: native(value => this.truthy(value)),
      len: native(value => list(value).length),
      list: native((value = []) => [...list(value)]),
      range: native((...values) => {
        const [first, second, step = 1] = values.map(unwrap);
        if (step === 0) throw new CodeError("range() needs a step that is not 0.");
        const [start, end] = second === undefined ? [0, first] : [first, second];
        if (Math.abs((end - start) / step) > MAX_SIZE) throw new CodeError("That range is too large for the practice runner.");
        const result = [];
        for (let i = start; step > 0 ? i < end : i > end; i += step) result.push(i);
        return result;
      }),
      sum: native(value => list(value).reduce((total, item) => this.operate("+", total, item), 0)),
      min: native(pick((a, b) => a < b)),
      max: native(pick((a, b) => a > b)),
      abs: native(value => (value instanceof PyFloat ? new PyFloat(Math.abs(value.value)) : Math.abs(value))),
      round: native((value, places) => {
        const scale = 10 ** (places || 0);
        const rounded = Math.round(unwrap(value) * scale) / scale;
        return places ? new PyFloat(rounded) : rounded;
      }),
      sorted: native(value => {
        return this.sort([...list(value)]);
      }),
      enumerate: native(value => list(value).map((item, index) => [index, item])),
      type: native(value => `<class '${value instanceof PyFloat ? "float" : { string: "str", number: "int", boolean: "bool" }[typeof value] || (isList(value) ? "list" : isObject(value) ? "dict" : "NoneType")}'>`)
    };
  }
  sort(items) {
    return items.sort((a, b) => { const [x, y] = [unwrap(a), unwrap(b)]; return x < y ? -1 : x > y ? 1 : 0; });
  }

  /* ---------- Methods such as name.toUpperCase() ---------- */

  method(object, name, line) {
    const run = listener => (...values) => this.call(listener, values);
    if (this.python) {
      const text = typeof object === "string" && {
        upper: () => object.toUpperCase(), lower: () => object.toLowerCase(), strip: () => object.trim(),
        title: () => object.replace(/\w+/g, word => word[0].toUpperCase() + word.slice(1).toLowerCase()),
        capitalize: () => object.charAt(0).toUpperCase() + object.slice(1).toLowerCase(),
        split: by => (by === undefined ? object.trim().split(/\s+/) : object.split(by)),
        replace: (from, to) => object.split(from).join(to),
        startswith: start => object.startsWith(start), endswith: end => object.endsWith(end),
        find: part => object.indexOf(part), count: part => object.split(part).length - 1,
        isdigit: () => /^\d+$/.test(object), join: items => items.map(item => this.show(item)).join(object)
      };
      const list = isList(object) && {
        append: value => { object.push(value); this.limit(object); return null; },
        extend: values => { object.push(...values); this.limit(object); return null; },
        insert: (index, value) => { object.splice(index, 0, value); return null; },
        pop: (index = -1) => {
          if (!object.length) throw new CodeError("You cannot pop from an empty list.", line);
          return object.splice(index, 1)[0];
        },
        remove: value => {
          const index = object.findIndex(item => this.equal(item, value));
          if (index < 0) throw new CodeError(`${this.show(value, true)} is not in the list.`, line);
          object.splice(index, 1);
          return null;
        },
        sort: () => { this.sort(object); return null; }, reverse: () => { object.reverse(); return null; },
        index: value => object.findIndex(item => this.equal(item, value)),
        count: value => object.filter(item => this.equal(item, value)).length
      };
      const dictionary = isObject(object) && {
        keys: () => Object.keys(object), values: () => Object.values(object), items: () => Object.entries(object),
        get: (key, fallback = null) => (Object.hasOwn(object, key) ? object[key] : fallback),
        pop: key => { const value = object[key]; delete object[key]; return value ?? null; }
      };
      const methods = text || list || dictionary || {};
      if (Object.hasOwn(methods, name)) return native(methods[name]);
      throw new CodeError(`${this.show(object, true)} has no method called ${name}().`, line);
    }
    const simple = (names, target) => Object.fromEntries(names.map(item => [item, (...values) => this.limit(target[item](...values))]));
    if (typeof object === "string") {
      if (name === "length") return object.length;
      const methods = simple(["toUpperCase", "toLowerCase", "trim", "includes", "startsWith", "endsWith", "indexOf", "slice", "substring", "split", "charAt", "concat"], object);
      methods.replace = (from, to) => object.replace(String(from), () => String(to));
      methods.replaceAll = (from, to) => this.limit(object.split(String(from)).join(String(to)));
      for (const item of ["repeat", "padStart", "padEnd"]) {
        methods[item] = (size, ...rest) => {
          if (size * (item === "repeat" ? object.length : 1) > MAX_SIZE) throw new CodeError("That text is too long for the practice runner.", line);
          return object[item](size, ...rest);
        };
      }
      return Object.hasOwn(methods, name) ? native(methods[name]) : undefined;
    }
    if (isList(object)) {
      if (name === "length") return object.length;
      const methods = simple(["pop", "shift", "includes", "indexOf", "slice", "splice", "concat", "reverse"], object);
      methods.push = (...values) => { object.push(...values); this.limit(object); return object.length; };
      methods.unshift = (...values) => { object.unshift(...values); this.limit(object); return object.length; };
      methods.join = (by = ",") => this.limit(object.map(item => this.show(item ?? "")).join(by));
      for (const item of ["map", "filter", "forEach", "find", "findIndex", "some", "every"]) methods[item] = listener => object[item](run(listener));
      methods.reduce = (listener, ...start) => object.reduce(run(listener), ...start);
      methods.sort = listener => (listener ? object.sort(run(listener)) : object.sort());
      return Object.hasOwn(methods, name) ? native(methods[name]) : undefined;
    }
    if (typeof object === "number") {
      if (name === "toFixed") return native(places => object.toFixed(places));
      if (name === "toString") return native(() => String(object));
    }
    return undefined;
  }

  /* ---------- Working out values ---------- */

  truthy(value) {
    const raw = unwrap(value);
    if (this.python) {
      if (isList(raw)) return raw.length > 0;
      if (isObject(raw)) return Object.keys(raw).length > 0;
    }
    return Boolean(raw);
  }
  equal(a, b) {
    const [x, y] = [unwrap(a), unwrap(b)];
    if (this.python && isList(x) && isList(y)) return x.length === y.length && x.every((item, index) => this.equal(item, y[index]));
    if (this.python && typeof x === "boolean" !== (typeof y === "boolean")) return Number(x) === Number(y) && typeof x !== "string" && typeof y !== "string";
    return x === y;
  }
  operate(operator, left, right, line) {
    if (operator === "==" || operator === "===") return !this.python && operator === "==" && typeof left !== "object" && typeof right !== "object" ? left == right : this.equal(left, right);
    if (operator === "!=" || operator === "!==") return !this.operate(operator === "!=" ? "==" : "===", left, right, line);
    if (operator === "in") {
      if (typeof right === "string") return right.includes(this.show(left));
      if (isList(right)) return right.some(item => this.equal(item, left));
      if (isObject(right)) return Object.hasOwn(right, left);
      throw new CodeError(`"in" needs text, a list, or a dictionary on its right.`, line);
    }
    const [x, y] = [unwrap(left), unwrap(right)];
    if (this.python) {
      if (operator === "+" && typeof x === "string" && typeof y === "string") return this.limit(x + y);
      if (operator === "+" && isList(x) && isList(y)) return this.limit([...x, ...y]);
      if (operator === "*" && (typeof x === "string" || isList(x)) && typeof y === "number") {
        if (x.length * y > MAX_SIZE) throw new CodeError("That is too long for the practice runner.", line);
        return typeof x === "string" ? x.repeat(Math.max(0, y)) : Array.from({ length: Math.max(0, x.length * y) }, (_, index) => x[index % x.length]);
      }
      const numeric = [x, y].every(item => typeof item === "number" || typeof item === "boolean");
      const comparable = typeof x === typeof y && typeof x === "string" && "<>=".includes(operator[0]);
      if (!numeric && !comparable) {
        const hint = operator === "+" && (typeof x === "string" || typeof y === "string") ? " Use str() to turn a number into text first." : "";
        throw new CodeError(`Python cannot use ${operator} with ${this.show(left, true)} and ${this.show(right, true)}.${hint}`, line);
      }
      if (["/", "//", "%"].includes(operator) && Number(y) === 0) throw new CodeError("You cannot divide by zero.", line);
    } else if (operator === "+" && [x, y].some(item => typeof item === "string" || (item && typeof item === "object"))) {
      return this.limit(this.show(x) + this.show(y));
    }
    const calculate = {
      "+": () => x + y, "-": () => x - y, "*": () => x * y, "/": () => x / y, "**": () => x ** y,
      "//": () => Math.floor(x / y),
      "%": () => (this.python ? ((x % y) + y) % y : x % y),
      "<": () => x < y, ">": () => x > y, "<=": () => x <= y, ">=": () => x >= y
    }[operator];
    const result = calculate();
    const isFloat = this.python && typeof result === "number" && (operator === "/" || left instanceof PyFloat || right instanceof PyFloat || !Number.isInteger(result));
    return isFloat ? new PyFloat(result) : result;
  }
  evaluate(node, scope) {
    this.steps += 1;
    if (this.steps > MAX_STEPS) throw new CodeError("This program ran for too long. Check that your loop can end.", node.line);
    switch (node.kind) {
      case "value": return node.value;
      case "name": {
        const home = scope.find(node.name);
        if (home) return home.values.get(node.name);
        const names = [];
        for (let item = scope; item; item = item.parent) names.push(...item.values.keys());
        const guess = closestName(node.name, names);
        throw new CodeError(`"${node.name}" has not been created yet.${guess ? ` Did you mean "${guess}"?` : ` ${SUPPORTED[this.language]}`}`, node.line);
      }
      case "template": return this.limit(node.parts.map(part => {
        if (typeof part === "string") return part;
        const value = this.evaluate(part.expression, scope);
        if (part.format?.endsWith("f")) return Number(unwrap(value)).toFixed(Math.min(20, Number(part.format.slice(1, -1))));
        if (part.format === ",") return Number(unwrap(value)).toLocaleString("en-US");
        return this.show(value);
      }).join(""));
      case "list": return this.limit(node.items.flatMap(item => (item.kind === "spread" ? this.items(this.evaluate(item.value, scope), node.line) : [this.evaluate(item, scope)])));
      case "object": {
        const object = Object.create(null);
        for (const entry of node.entries) {
          if (entry.spread) { const from = this.evaluate(entry.spread, scope); for (const key of Object.keys(from || {})) object[key] = from[key]; }
          else object[this.show(this.evaluate(entry.key, scope))] = this.evaluate(entry.value, scope);
        }
        return object;
      }
      case "unary": {
        const value = node.operator === "typeof" && node.value.kind === "name" && !scope.find(node.value.name) ? undefined : this.evaluate(node.value, scope);
        if (node.operator === "!") return !this.truthy(value);
        if (node.operator === "typeof") return isFunction(value) ? "function" : typeof value;
        const number = Number(unwrap(value)) * (node.operator === "-" ? -1 : 1);
        return value instanceof PyFloat ? new PyFloat(number) : number;
      }
      case "logic": {
        const left = this.evaluate(node.left, scope);
        if (node.operator === "??") return left ?? this.evaluate(node.right, scope);
        return (node.operator === "&&") === this.truthy(left) ? this.evaluate(node.right, scope) : left;
      }
      case "binary": return this.operate(node.operator, this.evaluate(node.left, scope), this.evaluate(node.right, scope), node.line);
      case "choose": return this.evaluate(this.truthy(this.evaluate(node.test, scope)) ? node.then : node.otherwise, scope);
      case "lambda": return this.makeFunction(node, scope);
      case "assign": {
        let value = this.evaluate(node.value, scope);
        if (node.operator) value = this.operate(node.operator, this.evaluate(node.target, scope), value, node.line);
        this.assign(node.target, value, scope);
        return value;
      }
      case "step": {
        const before = this.evaluate(node.target, scope);
        const after = before + (node.operator === "++" ? 1 : -1);
        this.assign(node.target, after, scope);
        return node.before ? after : before;
      }
      case "member": {
        const object = this.evaluate(node.object, scope);
        if (object === null || object === undefined) throw new CodeError(`You cannot read "${node.name}" from ${this.show(object)}.`, node.line);
        if (!this.python && isObject(object)) return Object.hasOwn(object, node.name) ? object[node.name] : undefined;
        return this.method(object, node.name, node.line);
      }
      case "index": return this.readIndex(this.evaluate(node.object, scope), this.evaluate(node.index, scope), node.line);
      case "slice": {
        const object = this.evaluate(node.object, scope);
        const [start, end, step] = [node.start, node.end, node.step].map(item => (item ? unwrap(this.evaluate(item, scope)) : undefined));
        let items = this.items(object, node.line);
        if (step < 0) items = [...items].reverse();
        items = items.slice(start, end).filter((_, index) => index % Math.abs(step || 1) === 0);
        return typeof object === "string" ? items.join("") : items;
      }
      case "comprehension": {
        const inner = new Scope(scope);
        const result = [];
        for (const item of this.items(this.evaluate(node.list, scope), node.line)) {
          this.declareTarget(node.target, item, inner);
          if (!node.test || this.truthy(this.evaluate(node.test, inner))) result.push(this.evaluate(node.value, inner));
        }
        return result;
      }
      case "call": {
        const callee = this.evaluate(node.callee, scope);
        const values = node.values.flatMap(item => (item.kind === "spread" ? this.items(this.evaluate(item.value, scope), node.line) : [this.evaluate(item, scope)]));
        if (!isFunction(callee)) {
          const name = node.callee.name || "This";
          throw new CodeError(`"${name}" is not a function.`, node.line);
        }
        const names = Object.keys(node.named || {});
        if (names.length) values.named = Object.fromEntries(names.map(name => [name, this.evaluate(node.named[name], scope)]));
        return this.call(callee, values, node.line);
      }
      default: throw new CodeError(SUPPORTED[this.language], node.line);
    }
  }
  items(value, line) {
    if (isList(value)) return value;
    if (typeof value === "string") return [...value];
    if (this.python && isObject(value)) return Object.keys(value);
    throw new CodeError(`I cannot loop over ${this.show(value, true)}.`, line);
  }
  readIndex(object, index, line) {
    const position = unwrap(index);
    if (isObject(object)) {
      const key = this.show(index);
      if (Object.hasOwn(object, key)) return object[key];
      if (this.python) throw new CodeError(`The key ${this.show(index, true)} is not in this dictionary.`, line);
      return undefined;
    }
    if (isList(object) || typeof object === "string") {
      if (typeof position !== "number") throw new CodeError(`A position must be a number, not ${this.show(index, true)}.`, line);
      const actual = this.python && position < 0 ? object.length + position : position;
      if (this.python && (actual < 0 || actual >= object.length)) throw new CodeError(`Position ${position} is outside the list. It has ${object.length} item${object.length === 1 ? "" : "s"}, and counting starts at 0.`, line);
      return Number.isInteger(actual) && actual >= 0 ? object[actual] : undefined;
    }
    throw new CodeError(`You cannot use [ ] on ${this.show(object, true)}.`, line);
  }
  assign(target, value, scope) {
    if (target.kind === "list") {
      const values = this.items(value, target.line);
      if (values.length !== target.items.length) throw new CodeError(`There are ${target.items.length} names but ${values.length} values.`, target.line);
      target.items.forEach((item, index) => this.assign(item, values[index], scope));
      return;
    }
    if (target.kind === "name") {
      if (this.python) { scope.values.set(target.name, value); return; }
      const home = scope.find(target.name);
      if (!home || home === this.builtins) throw new CodeError(`"${target.name}" has not been created yet. Start with let or const.`, target.line);
      if (home.constants.has(target.name)) throw new CodeError(`"${target.name}" was made with const, so it cannot change. Use let instead.`, target.line);
      home.values.set(target.name, value);
      return;
    }
    const object = this.evaluate(target.object, scope);
    const key = target.kind === "member" ? target.name : this.evaluate(target.index, scope);
    if (isObject(object)) object[this.show(key)] = value;
    else if (isList(object)) {
      const index = this.python && unwrap(key) < 0 ? object.length + unwrap(key) : unwrap(key);
      if (!Number.isInteger(index) || index < 0 || index > (this.python ? object.length - 1 : MAX_SIZE)) throw new CodeError(`Position ${this.show(key)} is outside the list.`, target.line);
      object[index] = value;
    } else throw new CodeError(`You cannot change a part of ${this.show(object, true)}.`, target.line);
  }
  declareTarget(target, value, scope) {
    if (target.kind === "name") scope.values.set(target.name, value);
    else target.items.forEach((item, index) => scope.values.set(item.name, this.items(value, target.line)[index]));
  }

  /* ---------- Functions ---------- */

  makeFunction(node, scope) {
    return {
      callable: true,
      run: values => {
        const inner = new Scope(scope);
        node.parameters.forEach((parameter, index) => {
          let value = values[index];
          if (values.named && Object.hasOwn(values.named, parameter.name)) value = values.named[parameter.name];
          if (value === undefined && parameter.fallback) value = this.evaluate(parameter.fallback, scope);
          if (value === undefined && this.python) throw new CodeError(`${node.name || "This function"}() is missing a value for "${parameter.name}".`, node.line);
          inner.values.set(parameter.name, value);
        });
        const signal = this.runBlock(node.body, inner);
        return signal?.type === "return" ? signal.value : (this.python ? null : undefined);
      }
    };
  }
  call(callee, values, line) {
    if (!isFunction(callee)) throw new CodeError("A function was expected here.", line);
    this.depth += 1;
    if (this.depth > MAX_DEPTH) throw new CodeError("This function keeps calling itself. Add a case that stops it.", line);
    try {
      if (callee.run) return callee.run(values); // A function the learner wrote.
      if (values.named) return this.callNamed(callee, values);
      return callee.callable(...values);
    } catch (error) {
      if (error instanceof CodeError && !error.line && line) throw new CodeError(error.message, line);
      if (error instanceof CodeError) throw error;
      throw new CodeError(`That did not work: ${error.message}`, line);
    } finally {
      this.depth -= 1;
    }
  }
  callNamed(callee, values) {
    if (callee === this.builtins.values.get("print")) {
      const { sep, end } = values.named;
      this.print(values.map(value => this.show(value)).join(sep === undefined ? " " : this.show(sep)) + (end === undefined || end === "\n" ? "" : this.show(end)));
      return null;
    }
    const result = callee.callable(...values);
    if (callee === this.builtins.values.get("sorted") && this.truthy(values.named.reverse)) result.reverse();
    return result;
  }

  /* ---------- Running statements ---------- */

  // Remembers the line that is about to run and what every variable holds.
  record(line, scope) {
    if (!this.trace || this.trace.length >= MAX_TRACE) return;
    const variables = [];
    const seen = new Set();
    for (let item = scope; item && item !== this.builtins; item = item.parent) {
      for (const [name, value] of item.values) {
        if (seen.has(name) || isFunction(value) || (isObject(value) && Object.values(value).some(isFunction))) continue;
        seen.add(name);
        variables.push({ name, value: this.show(value, true) });
      }
    }
    this.trace.push({ line, variables, outputCount: this.output.length });
  }
  runBlock(body, scope) {
    // In JavaScript a function can be used above the line where it is written.
    if (!this.python) for (const node of body) if (node.kind === "function") scope.values.set(node.name, this.makeFunction(node, scope));
    for (const node of body) {
      const signal = this.runStatement(node, scope);
      if (signal) return signal; // return, break, or continue
    }
    return null;
  }
  inner(scope) { return this.python ? scope : new Scope(scope); }
  runStatement(node, scope) {
    this.steps += 1;
    if (this.steps > MAX_STEPS) throw new CodeError("This program ran for too long. Check that your loop can end.", node.line);
    if (!["empty", "for", "while", "each", "block"].includes(node.kind) && !node.quiet && !(node.kind === "function" && !this.python)) this.record(node.line, scope);
    switch (node.kind) {
      case "empty": return null;
      case "expression": this.evaluate(node.expression, scope); return null;
      case "declare":
        for (const item of node.items) {
          if (node.keyword !== "var" && scope.values.has(item.name)) throw new CodeError(`"${item.name}" already exists. Remove ${node.keyword} to change its value.`, node.line);
          scope.values.set(item.name, item.value ? this.evaluate(item.value, scope) : undefined);
          if (node.constant) scope.constants.add(item.name);
        }
        return null;
      case "function": scope.values.set(node.name, this.makeFunction(node, scope)); return null;
      case "return": return { type: "return", value: node.value ? this.evaluate(node.value, scope) : (this.python ? null : undefined) };
      case "break": return { type: "break" };
      case "continue": return { type: "continue" };
      case "block": return this.runBlock(node.body, this.inner(scope));
      case "if":
        if (this.truthy(this.evaluate(node.test, scope))) return this.runBlock(node.then, this.inner(scope));
        return node.otherwise ? this.runBlock(node.otherwise, this.inner(scope)) : null;
      case "while":
        while (true) {
          this.record(node.line, scope);
          if (!this.truthy(this.evaluate(node.test, scope))) return null;
          const signal = this.runBlock(node.body, this.inner(scope));
          if (signal?.type === "break") return null;
          if (signal?.type === "return") return signal;
        }
      case "for": {
        const loop = new Scope(scope);
        if (node.start?.kind === "declare") for (const item of node.start.items) loop.values.set(item.name, item.value ? this.evaluate(item.value, loop) : undefined);
        else if (node.start) this.evaluate(node.start.expression, loop);
        while (true) {
          this.record(node.line, loop);
          if (node.test && !this.truthy(this.evaluate(node.test, loop))) return null;
          const signal = this.runBlock(node.body, new Scope(loop));
          if (signal?.type === "break") return null;
          if (signal?.type === "return") return signal;
          if (node.update) this.evaluate(node.update, loop);
        }
      }
      case "each":
        for (const item of this.items(this.evaluate(node.list, scope), node.line)) {
          const loop = this.inner(scope);
          this.declareTarget(node.target, item, loop);
          this.record(node.line, loop);
          const signal = this.runBlock(node.body, this.inner(loop));
          if (signal?.type === "break") return null;
          if (signal?.type === "return") return signal;
        }
        return null;
      default: throw new CodeError(SUPPORTED[this.language], node.line);
    }
  }
}

/* ==================== 4. SQL ==================== */

// A fresh copy is made for every run, so learners can delete rows without worry.
const sampleTables = () => ({
  students: {
    columns: ["id", "name", "grade", "club_id"],
    rows: [
      { id: 1, name: "Avery", grade: 92, club_id: 1 },
      { id: 2, name: "Jordan", grade: 85, club_id: 2 },
      { id: 3, name: "Sam", grade: 97, club_id: 1 },
      { id: 4, name: "Mina", grade: 78, club_id: 3 },
      { id: 5, name: "Kai", grade: 88, club_id: 2 }
    ]
  },
  clubs: {
    columns: ["id", "club_name"],
    rows: [{ id: 1, club_name: "Robotics" }, { id: 2, club_name: "Art" }, { id: 3, club_name: "Chess" }]
  }
});
const SQL_HELP = "Try a beginner query such as: SELECT name FROM students;";

function tokenizeSql(source) {
  const tokens = [];
  const pattern = /\s+|--[^\n]*|'((?:[^']|'')*)'|"([^"]*)"|(\d+(?:\.\d+)?)|([A-Za-z_]\w*(?:\.(?:[A-Za-z_]\w*|\*))?)|(<=|>=|<>|!=|[=<>(),;*+-])/gy;
  let line = 1;
  while (pattern.lastIndex < source.length) {
    const start = pattern.lastIndex;
    const match = pattern.exec(source);
    if (!match) throw new CodeError(source[start] === "'" ? "This text is missing its closing ' quote." : `I don't recognize the character "${source[start]}".`, line);
    if (match[1] !== undefined) tokens.push({ type: "text", value: match[1].replace(/''/g, "'"), line });
    else if (match[2] !== undefined) tokens.push({ type: "text", value: match[2], line });
    else if (match[3] !== undefined) tokens.push({ type: "number", value: Number(match[3]), line });
    else if (match[4]) tokens.push({ type: "word", value: match[4], line });
    else if (match[5]) tokens.push({ type: "symbol", value: match[5], line });
    line += match[0].split("\n").length - 1;
  }
  tokens.push({ type: "end", value: "the end of your query", line });
  return tokens;
}

const SQL_FUNCTIONS = {
  COUNT: values => values.length,
  SUM: values => values.reduce((a, b) => a + b, 0),
  AVG: values => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length * 100) / 100 : null),
  MIN: values => (values.length ? values.reduce((a, b) => (b < a ? b : a)) : null),
  MAX: values => (values.length ? values.reduce((a, b) => (b > a ? b : a)) : null)
};

class SqlRunner {
  constructor(source) { this.tokens = tokenizeSql(source); this.position = 0; this.tables = sampleTables(); }
  get token() { return this.tokens[this.position]; }
  is(word) { return ["word", "symbol"].includes(this.token.type) && String(this.token.value).toUpperCase() === word; }
  take(word) { if (!this.is(word)) return false; this.position += 1; return true; }
  need(word) { if (!this.take(word)) throw new CodeError(`I expected ${word} but found "${this.token.value}". ${SQL_HELP}`, this.token.line); }
  word(reason) {
    if (this.token.type !== "word") throw new CodeError(`I expected ${reason} but found "${this.token.value}".`, this.token.line);
    return this.tokens[this.position++].value;
  }
  table() {
    const { line } = this.token;
    const name = this.word("a table name").toLowerCase();
    if (!Object.hasOwn(this.tables, name)) throw new CodeError(`There is no table called "${name}". The practice tables are students and clubs.`, line);
    return name;
  }
  // "students.name" and "name" both work. "score" is an older name for "grade".
  column(name, tables, line) {
    const parts = name.toLowerCase().split(".");
    const column = parts.at(-1) === "score" ? "grade" : parts.at(-1);
    const table = parts.length > 1 ? parts[0] : tables.find(item => this.tables[item].columns.includes(column));
    if (!table || !tables.includes(table) || !this.tables[table].columns.includes(column)) {
      throw new CodeError(`There is no column called "${name}". Try: ${tables.flatMap(item => this.tables[item].columns).join(", ")}.`, line);
    }
    return `${table}.${column}`;
  }
  run() {
    const results = [];
    while (this.token.type !== "end") {
      if (this.take(";")) continue;
      if (this.take("SELECT")) results.push(this.select());
      else if (this.take("INSERT")) results.push(this.insert());
      else if (this.take("UPDATE")) results.push(this.update());
      else if (this.take("DELETE")) results.push(this.remove());
      else throw new CodeError(`I don't know how to start with "${this.token.value}". ${SQL_HELP}`, this.token.line);
      if (this.token.type !== "end") this.need(";");
    }
    if (!results.length) throw new CodeError(SQL_HELP);
    return results;
  }
  select() {
    // The columns come before FROM, but need the table's name to be checked. So
    // remember this place, read FROM first, and then come back.
    const start = this.position;
    while (!this.is("FROM") && this.token.type !== "end" && !this.is(";")) this.position += 1;
    this.need("FROM");
    const tables = [this.table()];
    let rows = this.tables[tables[0]].rows.map(row => this.label(tables[0], row));
    while (this.is("JOIN") || this.is("INNER")) {
      this.take("INNER");
      this.need("JOIN");
      const next = this.table();
      tables.push(next);
      this.need("ON");
      const test = this.condition(tables);
      rows = rows.flatMap(row => this.tables[next].rows.map(other => ({ ...row, ...this.label(next, other) }))).filter(test);
    }
    if (this.take("WHERE")) rows = rows.filter(this.condition(tables));
    let group = null;
    if (this.take("GROUP")) { this.need("BY"); group = this.column(this.word("a column name"), tables, this.token.line); }
    const afterFrom = this.position;
    this.position = start;
    const distinct = this.take("DISTINCT");
    const columns = this.columns(tables);
    this.need("FROM");
    this.position = afterFrom;

    // Totals such as COUNT and AVG turn many rows into one row per group.
    let table;
    if (group || columns.some(column => column.summarize)) {
      const groups = new Map();
      if (!group) groups.set("all", rows);
      else for (const row of rows) groups.set(row[group], [...(groups.get(row[group]) || []), row]);
      table = [...groups.values()].map(items => ({ source: items[0] || {}, values: columns.map(column => (column.summarize ? column.summarize(items) : items[0]?.[column.key])) }));
    } else {
      table = rows.map(row => ({ source: row, values: columns.map(column => row[column.key]) }));
    }
    if (distinct) table = table.filter((row, index) => table.findIndex(other => JSON.stringify(other.values) === JSON.stringify(row.values)) === index);

    if (this.take("ORDER")) {
      this.need("BY");
      const orders = [];
      do {
        const { line } = this.token;
        const name = this.word("a column name");
        const shown = columns.findIndex(column => column.name.toLowerCase() === name.toLowerCase());
        const key = shown < 0 ? this.column(name, tables, line) : null;
        const direction = this.take("DESC") ? -1 : (this.take("ASC"), 1);
        orders.push({ value: row => (shown < 0 ? row.source[key] : row.values[shown]), direction });
      } while (this.take(","));
      table.sort((a, b) => {
        for (const { value, direction } of orders) {
          if (value(a) < value(b)) return -direction;
          if (value(a) > value(b)) return direction;
        }
        return 0;
      });
    }
    if (this.take("LIMIT")) {
      if (this.token.type !== "number") throw new CodeError("LIMIT needs a number after it.", this.token.line);
      table = table.slice(0, this.tokens[this.position++].value);
    }
    return { columns: columns.map(column => column.name), rows: table.map(row => row.values) };
  }
  label(table, row) { return Object.fromEntries(Object.entries(row).map(([key, value]) => [`${table}.${key}`, value])); }
  columns(tables) {
    const columns = [];
    do {
      const { line } = this.token;
      if (this.take("*")) {
        for (const table of tables) for (const column of this.tables[table].columns) columns.push({ name: column, key: `${table}.${column}` });
        continue;
      }
      const word = this.word("a column name");
      let column;
      if (Object.hasOwn(SQL_FUNCTIONS, word.toUpperCase()) && this.take("(")) {
        const everything = this.take("*");
        const inside = everything ? "*" : this.word("a column name");
        const key = everything ? null : this.column(inside, tables, line);
        this.need(")");
        column = { name: `${word.toUpperCase()}(${inside})`, summarize: rows => SQL_FUNCTIONS[word.toUpperCase()](key ? rows.map(row => row[key]).filter(value => value !== null && value !== undefined) : rows) };
      } else {
        column = { name: word.toLowerCase().split(".").at(-1), key: this.column(word, tables, line) };
      }
      if (this.take("AS")) column.name = this.word("a new column name");
      columns.push(column);
    } while (this.take(","));
    return columns;
  }
  // Each condition becomes a small function that answers "should this row stay?"
  condition(tables) {
    const either = () => { let left = both(); while (this.take("OR")) { const [a, b] = [left, both()]; left = row => a(row) || b(row); } return left; };
    const both = () => { let left = single(); while (this.take("AND")) { const [a, b] = [left, single()]; left = row => a(row) && b(row); } return left; };
    const value = () => {
      const { type, value: raw, line } = this.token;
      if (this.take("-")) { const number = value(); return row => -number(row); }
      this.position += 1;
      if (type === "number" || type === "text") return () => raw;
      if (type === "word") { if (/^null$/i.test(raw)) return () => null; const key = this.column(raw, tables, line); return row => row[key]; }
      throw new CodeError(`I did not expect "${raw}" in this condition.`, line);
    };
    const single = () => {
      if (this.take("NOT")) { const test = single(); return row => !test(row); }
      if (this.take("(")) { const test = either(); this.need(")"); return test; }
      const left = value();
      const { line } = this.token;
      if (this.take("LIKE")) {
        const pattern = String(value()({})).toLowerCase();
        const matches = (text, wanted) => { // % means "anything", and _ means "one character".
          if (!wanted) return !text;
          if (wanted[0] === "%") return matches(text, wanted.slice(1)) || (text !== "" && matches(text.slice(1), wanted));
          return text !== "" && (wanted[0] === "_" || wanted[0] === text[0]) && matches(text.slice(1), wanted.slice(1));
        };
        if ((pattern.match(/%/g) || []).length > 4) throw new CodeError("Use up to four % signs in LIKE.", line);
        return row => matches(String(left(row)).toLowerCase(), pattern);
      }
      if (this.take("IN")) {
        this.need("(");
        const choices = [];
        do choices.push(value()); while (this.take(","));
        this.need(")");
        return row => choices.some(choice => choice(row) === left(row));
      }
      if (this.take("BETWEEN")) { const low = value(); this.need("AND"); const high = value(); return row => left(row) >= low(row) && left(row) <= high(row); }
      if (this.take("IS")) { const not = this.take("NOT"); this.need("NULL"); return row => (left(row) === null || left(row) === undefined) !== not; }
      const operator = this.token.value;
      const compare = { "=": (a, b) => a === b, "!=": (a, b) => a !== b, "<>": (a, b) => a !== b, "<": (a, b) => a < b, ">": (a, b) => a > b, "<=": (a, b) => a <= b, ">=": (a, b) => a >= b }[operator];
      if (!compare) throw new CodeError(`I expected a comparison such as = or > but found "${operator}".`, line);
      this.position += 1;
      const right = value();
      return row => compare(left(row), right(row));
    };
    return either();
  }
  literal() {
    const negative = this.take("-");
    const { type, value, line } = this.token;
    if (type !== "number" && type !== "text" && !this.is("NULL")) throw new CodeError(`I expected a value but found "${value}". Put text inside 'quotes'.`, line);
    this.position += 1;
    if (type === "word") return null;
    return negative ? -value : value;
  }
  changed(count, verb) { return { message: `${count} row${count === 1 ? "" : "s"} ${verb}.` }; }
  insert() {
    this.need("INTO");
    const name = this.table();
    const table = this.tables[name];
    let columns = table.columns;
    if (this.take("(")) {
      columns = [];
      do columns.push(this.column(this.word("a column name"), [name], this.token.line).split(".")[1]); while (this.take(","));
      this.need(")");
    }
    this.need("VALUES");
    let count = 0;
    do {
      const { line } = this.token;
      this.need("(");
      const values = [];
      do values.push(this.literal()); while (this.take(","));
      this.need(")");
      if (values.length !== columns.length) throw new CodeError(`There are ${columns.length} columns but ${values.length} values.`, line);
      const row = Object.fromEntries(table.columns.map(column => [column, null]));
      columns.forEach((column, index) => { row[column] = values[index]; });
      row.id ??= Math.max(0, ...table.rows.map(item => item.id)) + 1;
      table.rows.push(row);
      count += 1;
    } while (this.take(","));
    return this.changed(count, "added");
  }
  matching(name) {
    if (!this.take("WHERE")) return () => true;
    const test = this.condition([name]);
    return row => test(this.label(name, row));
  }
  update() {
    const name = this.table();
    this.need("SET");
    const changes = [];
    do {
      const column = this.column(this.word("a column name"), [name], this.token.line).split(".")[1];
      this.need("=");
      if (this.token.type === "word" && !this.is("NULL")) { // grade = grade + 5
        const from = this.column(this.word("a column name"), [name], this.token.line).split(".")[1];
        const sign = this.take("+") ? 1 : (this.need("-"), -1);
        const amount = this.literal();
        changes.push(row => { row[column] = row[from] + sign * amount; });
      } else { const value = this.literal(); changes.push(row => { row[column] = value; }); }
    } while (this.take(","));
    const rows = this.tables[name].rows.filter(this.matching(name));
    rows.forEach(row => changes.forEach(change => change(row)));
    return this.changed(rows.length, "updated");
  }
  remove() {
    this.need("FROM");
    const table = this.table();
    const test = this.matching(table);
    const before = this.tables[table].rows.length;
    this.tables[table].rows = this.tables[table].rows.filter(row => !test(row));
    return this.changed(before - this.tables[table].rows.length, "deleted");
  }
}

const cell = value => (value === null || value === undefined ? "NULL" : String(value));

/* ==================== 5. What the rest of the site uses ==================== */

/*
  Runs code and always returns an answer instead of throwing an error:
    output   the lines that were printed
    error    a friendly message, or null
    line     the line with the mistake, or null
    trace    every step, when options.trace is true
    results  the tables from a SQL query
*/
export function runCode(language, source, options = {}) {
  if (language === "SQL") {
    try {
      const results = new SqlRunner(source).run();
      return { output: results.map(resultText), results, error: null, line: null, trace: [] };
    } catch (error) {
      return { output: [], results: [], error: error.message, line: error.line || null, trace: [] };
    }
  }
  const python = language === "Python";
  const runner = new Runner(python ? "Python" : "JavaScript", options);
  try {
    const program = python
      ? new PythonParser(tokenizePython(source), "Python").program()
      : new JavaScriptParser(tokenizeJavaScript(source), "JavaScript").program();
    runner.runBlock(program, runner.globals);
    runner.record(null, runner.globals); // The final step shows the finished variables.
    return { output: runner.output, error: null, line: null, trace: runner.trace || [], results: [] };
  } catch (error) {
    const message = error instanceof CodeError ? error.message : "The practice runner could not read this code.";
    return { output: runner.output, error: message, line: error.line || null, trace: runner.trace || [], results: [] };
  }
}

const resultText = result => result.message || [result.columns.join(" | "), ...result.rows.map(row => row.map(cell).join(" | "))].join("\n");

// The simple versions return the output as text, or throw an error.
function runAsText(language, source, emptyMessage) {
  const { output, error } = runCode(language, source);
  if (error) throw new Error(error);
  return output.length ? output.join("\n") : emptyMessage;
}
export const runJavaScriptPractice = source => runAsText("JavaScript", source, "Program finished with no console output.");
export const runPythonPractice = source => runAsText("Python", source, "Program finished with no printed output.");
export const runSqlPractice = source => runAsText("SQL", source, "");
