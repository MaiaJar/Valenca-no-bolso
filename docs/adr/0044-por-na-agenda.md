# 0044. "Pôr na agenda"

- Status: accepted (2026-12-06)

## Context
Exam steps (sending titles, appeals, results) and events have dates that are easy to miss. The site cannot send reminders: it collects no contact and has no server. The person's own calendar can.

## Decision
- Every agenda session and every dated step of an opportunity shows "Pôr na agenda" with two links:
  - **Google Agenda**: a `calendar.google.com/calendar/render?action=TEMPLATE` link with title, date, place and description filled in. Nothing is sent until the person taps, and they still have to save it. Most phones in Valença are Android, where Google Agenda does not open .ics files.
  - **Outras agendas**: an `.ics` file (RFC 5545) built with the site, one per session or step, for iPhone, Samsung, Outlook and others.
- Times are converted to UTC with a fixed three-hour offset (no daylight saving in Brazil since 2019). Steps are all-day items, with the end date when the step lasts several days. Each item carries a reminder: two hours before a session, 9h the day before a step.
- The description says that dates can change and links back to the official source or the opportunity page.
- `lib/calendar-file.ts` holds the pure functions (escaping, line folding, file, Google link), tested in `tests/calendar-file.test.ts`. The generated files were also checked with a separate iCalendar parser.

## Consequences
- An item already in someone's calendar does not change if the date changes later; the description points to the page to check.
- Steps without a published date get no link.
