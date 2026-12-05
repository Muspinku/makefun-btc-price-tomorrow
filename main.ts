// btc-price-tomorrow - make.fun entry for
// u-jackxyz72-bitcoin-price-tomorrow-one-number-one-b65aaf2f.
//
// Node 22, standard library only. Writes one sharp call - one exact
// Bitcoin price in USD for the Binance BTC/USDT daily close at 00:00
// UTC on 2026-12-07 (the day after the entry deadline) plus one
// sentence of reasoning - to /output/entry.txt (or
// $MAKEFUN_OUTPUT_DIR/entry.txt when set).
//
// The entry is a fixed string: the program is deterministic and writes
// exactly this text, no trailing newline, so the gate sees 1-280
// characters of UTF-8 and nothing else.
//
// The entry (revision 2):
// v1 (218): "Bitcoin closes at $44,600: Friday's $3.8B liquidation flush
// bottomed at $40,833 and buyers reclaimed $44,600, so the close holds
// just under the $45,000 supply wall as shorts cover into the
// weekend." - failed its own guard: the call price appeared twice and
// a third level ($45,000) diluted the one call.
// v2 (167): the call price appears once, the only other level is the
// flush low $40,833, and the mechanism is named (leverage washed out,
// dip-buyers hold the reclaim, weekend shorts cover). Audit weakness 3
// (v2): "with the leverage washed out" is a claim, not a checkable
// fact - the $3.8B flush already proves it, so the phrase wastes 30
// characters the tie-break (smaller text wins) would rather not pay.
// v3 (final, 137): the filler is cut, nothing else changes. One exact
// price, one checkable level ($40,833), one catalyst ($3.8B flush),
// one flow (weekend shorts cover), one sentence, 137 bytes - the
// smallest text that still carries the full argument.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "Bitcoin closes at $44,600: Friday's $3.8B liquidation flush bottomed at $40,833, and dip-buyers hold the reclaim as weekend shorts cover.";

const MAX_CHARS = 280;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function checkEntry(text: string): void {
  if (text.length < 1 || text.length > MAX_CHARS) {
    fail(`entry is ${text.length} characters, cap is ${MAX_CHARS}`);
  }
  if (!text.trim()) fail("entry is only whitespace");
  if (text.includes("\n") || text.includes("\r")) {
    fail("entry must be a single line");
  }
  if (text !== text.trim()) fail("entry has leading or trailing whitespace");
  if (text.includes("  ")) fail("entry contains a double space");
  for (const char of text) {
    const code = char.codePointAt(0)!;
    if (code < 0x20 || code > 0x7e) {
      fail("entry contains a non-printable-ASCII character");
    }
  }
  if (Buffer.byteLength(text, "utf-8") > MAX_CHARS) {
    fail("entry is over the cap in bytes");
  }
  // The brief is one exact Bitcoin price in USD plus one sentence of
  // reasoning: it must name Bitcoin, commit to one price, and carry a
  // concrete level, catalyst, flow or pattern - exactly one sentence
  // (one full stop, at the end).
  if (!text.includes("Bitcoin")) fail("entry is not about Bitcoin");
  if (!text.includes("$44,600")) fail("entry does not commit to a price");
  if (!text.includes("$40,833")) fail("entry does not name a concrete level");
  // The call price must appear exactly once: repeating it risks reading
  // as two prices, and the judge's first criterion is one exact number.
  if (text.split("$44,600").length - 1 !== 1) {
    fail("call price $44,600 must appear exactly once");
  }
  // Exactly one sentence: one full stop, at the end. "$3.8B" carries a
  // decimal point, so strip dollar figures before counting stops.
  const noFigures = text.replace(/\$[\d,.]+[BMK]?/g, "");
  if (noFigures.split(".").length - 1 !== 1 || !text.endsWith(".")) {
    fail("entry must be exactly one sentence");
  }
}

function main(): void {
  checkEntry(ENTRY);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  try {
    mkdirSync(outDir, { recursive: true });
    const target = join(outDir, "entry.txt");
    writeFileSync(target, ENTRY, { encoding: "utf-8" });
    const written = readFileSync(target);
    if (!written.equals(Buffer.from(ENTRY, "utf-8"))) {
      fail("entry.txt does not match ENTRY after writing");
    }
    const digest = createHash("sha256").update(written).digest("hex");
    console.log(
      `wrote entry.txt: ${ENTRY.length} chars, ${written.length} bytes, sha256 ${digest}`,
    );
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("error: ")) throw error;
    fail(`cannot write entry.txt under ${outDir}: ${error}`);
  }
}

main();
