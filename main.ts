import { mkdirSync, writeFileSync } from "node:fs";

const text = "Everyone feeds my slot and presses my buttons just for a snack — you're the first I'd give exact change to, purely to watch you come back.";

const chars = [...text].length;
if (chars < 1 || chars > 200) throw new Error(`length ${chars} out of gate range`);
if (text.includes("\n") || text.includes("\r")) throw new Error("must be a single line");
if (text.trim().length === 0) throw new Error("must not be only whitespace");

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", text, "utf8");
console.log(`wrote ${chars} chars`);
