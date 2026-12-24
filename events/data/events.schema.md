# Event Data Schema (`events.json`)

The prototype renders all event cards dynamically from `/data/events.json` (or any PHP/MySQL API endpoint returning the same JSON array).

## Field Reference

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Yes | Unique stable identifier (e.g. `"evt-2026-12-15-discovery"`). |
| `slug` | `string` | Yes | URL-friendly slug. |
| `title` | `string` | Yes | Event title shown on the card. |
| `type` | `string` | Yes | Badge label displayed top-right on the card image (e.g. `"In-Person Seminar"`, `"University Fair"`, `"Live Webinar"`). |
| `format` | `"online" \| "in-person"` | Yes | Drives the **Online Webinars** and **In-Person Fairs** filters. |
| `category` | `string` | Yes | Sub-classification (`"seminar"`, `"fair"`, `"workshop"`, `"webinar"`). |
| `startDateTime` | `string` (ISO 8601) | Yes | Start timestamp with timezone offset (e.g. `"2026-12-15T11:00:00+05:30"`). Used for the date badge and sorting. |
| `endDateTime` | `string` (ISO 8601) | Yes | End timestamp with timezone offset. **Automatic status rule:** `endDateTime >= now` → Upcoming; `endDateTime < now` → Past. |
| `timezone` | `string` | Yes | IANA timezone, e.g. `"Asia/Kolkata"`. |
| `description` | `string` | Yes | Concise 1–2 sentence event summary. |
| `location` | `object` | Yes | `{ "name": string, "mapUrl": string \| null, "onlineLink": string \| null }`. |
| `capacityNote` | `string` | Yes | Third icon row (e.g. `"Free Entry (Seats Limited to 35)"`). |
| `countries` | `string[]` | No | Destination focus countries indexed by live search. |
| `speakers` | `string[]` | No | Speaker names or counsellor roles indexed by live search. |
| `tags` | `string[]` | No | Searchable topic keywords. |
| `image` | `object` | Yes | `{ "src": string, "alt": string }`. |
| `cta` | `object` | Yes | `{ "label": string, "url": string, "external": boolean }`. |
| `isDemo` | `boolean` | No | Set `true` for placeholder/demo items. Never included in production Past Highlights. |
| `recapUrl` | `string` | No | *(Past events only)* Link to session summary, slides, or video recap. |
| `gallery` | `string[]` | No | *(Past events only)* Array of verified photo URLs from the completed event. |

## Adding Real Past Events Later (Commented Example)

Past Highlights are computed automatically whenever `endDateTime < now` **and** `isDemo !== true`.
The prototype ships with zero past events so the **Past Highlights** tab displays the empty state cleanly.

To add a real completed event once available, append an object like the disabled example below (with `isDemo: false` or omitted):

```jsonc
/*
{
  "id": "evt-2026-10-12-uk-admissions-recap",
  "slug": "uk-admissions-workshop-october-recap",
  "title": "UK Russell Group Admissions Workshop",
  "type": "In-Person Seminar",
  "format": "in-person",
  "category": "seminar",
  "startDateTime": "2026-10-12T11:00:00+05:30",
  "endDateTime": "2026-10-12T13:30:00+05:30",
  "timezone": "Asia/Kolkata",
  "description": "Recap of our Vadodara guidance session covering UCAS personal statements and 2027 deadlines.",
  "location": {
    "name": "MSA Centre, Urban 2, Bhayli, Vadodara",
    "mapUrl": "https://maps.google.com/?q=Urban+2+Bhayli+Vadodara",
    "onlineLink": null
  },
  "capacityNote": "Session Completed",
  "countries": ["UK"],
  "speakers": ["Confirmed Speaker Name"],
  "tags": ["UCAS", "UK", "recap"],
  "image": {
    "src": "assets/img/events/real-event-photo.jpg",
    "alt": "Students at MSA Vadodara seminar"
  },
  "cta": {
    "label": "View Session Recap",
    "url": "/recaps/uk-admissions-workshop",
    "external": false
  },
  "recapUrl": "/recaps/uk-admissions-workshop",
  "gallery": [
    "assets/img/recaps/uk-1.jpg",
    "assets/img/recaps/uk-2.jpg"
  ],
  "isDemo": false
}
*/
```

## Developer QA Toggles (URL Query Parameters)

- `?demo=past` — Injects clearly labelled `"SAMPLE – NOT A REAL EVENT"` past cards to test the Past Highlights layout (only active when `MSA_CONFIG.ENABLE_PAST_DEMO` is `true`).
- `?now=2027-01-12` — Overrides the current date/time during QA to verify automatic date-driven classification between Upcoming and Past.
