// ============================================================================
// One Line, One Minute: The Vending Machine
// ============================================================================
//
// Purpose
// -------
// This program produces exactly one line of text for the make.fun entry
// "One Line, One Minute: The Vending Machine" and writes that line to
// /output/entry.txt.
//
// The joke is told from the point of view of a vending machine. Everyone
// else feeds the machine coins and presses its buttons only because they
// want a snack. The person being addressed is different: the machine would
// happily hand them exact change, not as a transaction, but as an excuse
// to see them return again. It is a small, affectionate twist on an
// otherwise purely mechanical relationship.
//
// Output contract
// ---------------
// - The output file is /output/entry.txt.
// - The file contains the entry line and nothing else.
// - There is no trailing newline at the end of the file.
// - The line itself is a single line: it contains no LF and no CR.
// - The line is between 1 and 200 characters long, counted in Unicode
//   code points rather than UTF-16 code units, so characters outside the
//   Basic Multilingual Plane are counted the way a human would count them.
// - The line is not blank and is not made up only of whitespace.
//
// Failure handling
// ----------------
// Every gate rule is checked by its own small function, and each function
// throws an Error with a message that names the specific rule that failed.
// If any check fails, the program exits before writing a bad entry, which
// is far better than silently producing a file that would be rejected.
//
// After writing, the program reads the file back and compares it
// byte-for-byte with the intended line. That self-verification step guards
// against partial writes, encoding surprises, and accidental extra bytes
// such as a trailing newline sneaking in at the last moment.
//
// Runtime: Node.js 22, no external dependencies, standard library only.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

// ----------------------------------------------------------------------------
// The entry line
// ----------------------------------------------------------------------------

// The final entry line. This wording is fixed for the submission and must
// not be edited casually: the joke depends on the exact phrasing, on the
// em dash in the middle, and on the closing reason for giving exact change.
const ENTRY_LINE =
  "Everyone feeds my slot and presses my buttons just for a snack — you're the first I'd give exact change to, purely to watch you come back.";

// The directory and file the entry is written to. The output directory is
// created if it does not already exist, so the program can run in a fresh
// environment without any manual setup first.
const OUTPUT_DIRECTORY = "/output";
const OUTPUT_PATH = "/output/entry.txt";

// Gate limits for the entry line, counted in Unicode code points.
const MIN_CODE_POINTS = 1;
const MAX_CODE_POINTS = 200;

/**
 * Count the number of Unicode code points in a string.
 *
 * Spreading a string into an array iterates it by code point, which is
 * the counting method the gate expects. Using `text.length` instead
 * would count UTF-16 code units and could over-count characters that
 * are represented by a surrogate pair.
 */
function countCodePoints(text: string): number {
  return [...text].length;
}

/**
 * Gate rule 1: the line must be within the allowed length range.
 *
 * The length is measured in code points (see countCodePoints) and must
 * be at least MIN_CODE_POINTS and at most MAX_CODE_POINTS. The error
 * message reports the actual count and the allowed range so a failure
 * is easy to diagnose without re-running anything by hand.
 */
function checkLengthInRange(text: string): number {
  const count = countCodePoints(text);
  if (count < MIN_CODE_POINTS) {
    throw new Error(
      `length gate failed: line has ${count} code points, ` +
        `but at least ${MIN_CODE_POINTS} is required`,
    );
  }
  if (count > MAX_CODE_POINTS) {
    throw new Error(
      `length gate failed: line has ${count} code points, ` +
        `but at most ${MAX_CODE_POINTS} are allowed`,
    );
  }
  return count;
}

/**
 * Gate rule 2: the line must be a single line.
 *
 * A line feed or a carriage return anywhere in the text would turn the
 * entry into more than one line, so both characters are rejected. They
 * are checked separately so the error message can say exactly which
 * kind of line break was found.
 */
function checkSingleLine(text: string): void {
  if (text.includes("\n")) {
    throw new Error("single-line gate failed: line contains a line feed (\\n)");
  }
  if (text.includes("\r")) {
    throw new Error(
      "single-line gate failed: line contains a carriage return (\\r)",
    );
  }
}

/**
 * Gate rule 3: the line must contain some non-whitespace content.
 *
 * An empty string is already caught by the length gate, but a string of
 * spaces or tabs would pass a naive length check while still being a
 * blank entry. Trimming the line and requiring something to remain
 * closes that loophole.
 */
function checkNotOnlyWhitespace(text: string): void {
  if (text.trim().length === 0) {
    throw new Error(
      "content gate failed: line is empty or contains only whitespace",
    );
  }
}

/**
 * Run every gate rule against the candidate line, in a fixed order.
 *
 * The order matters for readability of failures: length is reported
 * first, then the single-line rule, then the whitespace rule. The
 * function returns the code-point count so the caller can log it
 * without counting the line a second time.
 */
function runAllGateChecks(text: string): number {
  const count = checkLengthInRange(text);
  checkSingleLine(text);
  checkNotOnlyWhitespace(text);
  return count;
}

/**
 * Write the entry line to the output file.
 *
 * The output directory is created recursively first, so nested paths
 * and a completely fresh filesystem both work. The line is written as
 * UTF-8 exactly as given: writeFileSync is deliberately not asked to
 * add anything, and no newline is appended here or anywhere else.
 */
function writeEntryFile(text: string): void {
  mkdirSync(OUTPUT_DIRECTORY, { recursive: true });
  writeFileSync(OUTPUT_PATH, text, "utf8");
}

/**
 * Verify the file on disk matches the intended line byte-for-byte.
 *
 * The file is read back as a Buffer rather than as a string so the
 * comparison happens at the byte level. That catches problems a string
 * comparison might hide, including a stray trailing newline, a byte
 * order mark, or a different encoding of the em dash. Any mismatch
 * throws with both byte lengths included in the message.
 */
function verifyWrittenFile(expected: string): void {
  const onDisk: Buffer = readFileSync(OUTPUT_PATH);
  const intended: Buffer = Buffer.from(expected, "utf8");
  if (!onDisk.equals(intended)) {
    throw new Error(
      `verification failed: ${OUTPUT_PATH} has ${onDisk.length} bytes, ` +
        `expected exactly ${intended.length} bytes matching the entry line`,
    );
  }
  // As an extra, explicit guard, state the no-trailing-newline rule in
  // its own check rather than relying only on the byte comparison.
  const lastByte = onDisk[onDisk.length - 1];
  if (lastByte === 0x0a || lastByte === 0x0d) {
    throw new Error(
      "verification failed: output file must not end with a newline",
    );
  }
}

// ----------------------------------------------------------------------------
// Main program
// ----------------------------------------------------------------------------

// Step 1: validate the entry line against every gate rule. If anything
// is wrong, this throws and nothing is written to disk at all.
const charCount = runAllGateChecks(ENTRY_LINE);

// Step 2: write the validated line to /output/entry.txt, creating the
// output directory first if it is missing.
writeEntryFile(ENTRY_LINE);

// Step 3: read the written file back and confirm it is byte-for-byte
// identical to the intended line, with no trailing newline.
verifyWrittenFile(ENTRY_LINE);

// Step 4: report success with the code-point count, so the console log
// confirms both that the program ran and how long the entry line is.
// Keeping this message in the original "wrote N chars" style also makes
// the output easy to scan for in build logs.
console.log(`wrote ${charCount} chars to ${OUTPUT_PATH}`);
console.log("all gate checks passed and output verified byte-for-byte");
