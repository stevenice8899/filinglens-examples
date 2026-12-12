#!/usr/bin/env node
// Minimal CLI for the FilingLens RapidAPI endpoint.
//
//   export RAPIDAPI_KEY=your_key
//   node example.mjs AAPL

const key = process.env.RAPIDAPI_KEY;
if (!key) {
  console.error("Set RAPIDAPI_KEY first (RapidAPI dashboard -> your app -> Security).");
  process.exit(1);
}

const ticker = (process.argv[2] || "AAPL").toUpperCase();
const host = "filinglens-us-company-data.p.rapidapi.com";
const url = `https://${host}/v1/changes/${encodeURIComponent(ticker)}?form=10-K&section=item-1a&limit=5`;

const res = await fetch(url, {
  headers: {
    "X-RapidAPI-Key": key,
    "X-RapidAPI-Host": host,
  },
});

const body = await res.json();
if (!res.ok) {
  console.error("HTTP", res.status, JSON.stringify(body));
  process.exit(1);
}

const { data } = body;
const { company, latest, previous, summary, changes } = data;

console.log(`${company.name} (${ticker}) — ${latest.filed_at} vs ${previous.filed_at}`);
console.log(`changed ${summary.changed} | added ${summary.added} | removed ${summary.removed} | unchanged ${summary.unchanged}`);
console.log("sources:");
console.log("  latest  ", latest.source_url);
console.log("  previous", previous.source_url);
console.log("\nfirst changed paragraphs:");
for (const item of (changes.changed || []).slice(0, 3)) {
  console.log(`- [${item.paragraph_id}] ${item.before.slice(0, 90)}... -> ${item.after.slice(0, 90)}...`);
}
