# Detecting 10-K risk factor changes with source links

Every year public companies rewrite their risk factors. Analysts and compliance
teams care less about the prose and more about a single question: **what changed
since the last annual report, and where does the original text prove it?**

Raw SEC EDGAR is free but hostile to automation: submissions are HTML, sections
move between filings, and paragraph boundaries differ from year to year. This
post shows a deterministic way to get an evidence-linked paragraph diff with a
single HTTP call, and how to read the result without trusting a black box.

## What the output looks like

A real comparison of Apple's 2025 and 2024 10-K, Item 1A (Risk Factors), returns:

```json
{
  "company": { "cik": "0000320193", "name": "Apple Inc.", "tickers": ["AAPL"] },
  "form": "10-K",
  "section": "item-1a",
  "latest":   { "filed_at": "2025-10-31", "accession_number": "0000320193-25-000079",
                "source_url": "https://www.sec.gov/Archives/edgar/data/320193/000032019325000079/aapl-20250927.htm" },
  "previous": { "filed_at": "2024-11-01", "accession_number": "0000320193-24-000123",
                "source_url": "https://www.sec.gov/Archives/edgar/data/320193/000032019324000123/aapl-20240928.htm" },
  "summary": { "added": 11, "removed": 20, "changed": 49, "unchanged": 41 },
  "changes": { "changed": [ { "paragraph_id": "p-3", "before": "...financial condition.",
                              "after": "...financial condition and stock price.",
                              "similarity": 0.92 } ] }
}
```

Three properties matter:

1. **Counts are complete.** `summary` covers the whole section; the detail arrays
   are capped by `limit` so payloads stay predictable.
2. **Both documents are cited.** `latest.source_url` and `previous.source_url`
   point at the exact filings, and each reference carries the reporting CIK.
3. **No model in the loop.** Paragraph matching is deterministic, so the same
   two filings always produce the same diff.

## Calling it

```bash
curl --request GET \
  --url 'https://filinglens-us-company-data.p.rapidapi.com/v1/changes/AAPL?form=10-K&section=item-1a&limit=25' \
  --header 'X-RapidAPI-Key: YOUR_KEY' \
  --header 'X-RapidAPI-Host: filinglens-us-company-data.p.rapidapi.com'
```

`item-7` (MD&A) is supported for 10-K comparisons; `item-1a` works for both
10-K and 10-Q. Invalid identifiers return structured 4xx errors rather than an
empty success.

## Turning it into a watchlist

The typical workflow is a nightly loop over a universe of tickers:

```js
for (const ticker of watchlist) {
  const res = await fetch(`${BASE}/v1/changes/${ticker}?form=10-K&section=item-1a`, { headers });
  const data = await res.json();
  if (data.summary.changed + data.summary.added > THRESHOLD) {
    queueReview(ticker, data.latest.source_url, data.previous.source_url, data.changes);
  }
}
```

Because every alert carries both source URLs, a reviewer can open the original
filing and confirm the change before it reaches a report.

## Free preview

You can browse the same comparisons without a key for 32 large US filers at
`/changes/{ticker}`, for example `/changes/AAPL`. Those pages are limited to three
changed paragraphs — enough to judge quality, not enough to replace the API.

## Cost and licensing

- Data comes from public SEC EDGAR endpoints; the service is independent and not
  affiliated with the SEC.
- The free RapidAPI plan includes 100 requests per month with a hard limit.
- Paid plans start at $25/month for 5,000 requests.

If you need section extraction, filing history or normalized XBRL facts as well,
the same API exposes `/v1/company`, `/v1/filings` and `/v1/facts`.

*Deterministic source comparison, not investment advice. Always verify material
data against the linked SEC filings.*


---

**API:** https://rapidapi.com/stevenice8899/api/filinglens-us-company-data

**Live examples:** https://filinglens-us-company-data.stevenice8899.workers.dev/changes

**Article:** https://filinglens-us-company-data.stevenice8899.workers.dev/blog/detecting-10-k-risk-factor-changes
