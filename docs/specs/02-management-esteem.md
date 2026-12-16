# Stockscreen — Management Esteem Spec

Nov 1, 2026 · @Alastair

This spec defines a company score built only from the talent-flow network of UK officers and staff. It is part of the [Stockscreen Rebuild overview](00-overview.md).

## Approach

The score is built on one premise: talented people tend to be hired by other talented people. Talent can't be measured directly, so the network of who hires from where stands in for it.

The objective is a company score that gives a testable signal. Company performance is left out of the score completely, so any later test of it against outcomes isn't circular. Until that test happens, the score describes a company's standing in the network and makes no claim that high scores are good.

## Data model

Four tables: people, organisations, tenures linking them, and merges recording how person records were combined. Internal IDs are the keys, because names change and aren't unique.

**people**

| Column | Type | Notes |
| --- | --- | --- |
| `person_id` | string | Internal stable ID |
| `ch_officer_ids` | list | Companies House officer IDs; one person may have several |
| `full_name` | string | Most common form |
| `name_variants` | list | Other spellings seen |
| `birth_month_year` | string, nullable | Helps tell people apart |

**organisations**

| Column | Type | Notes |
| --- | --- | --- |
| `org_id` | string | Internal stable ID |
| `org_type` | enum | Company or university |
| `ch_number` | string, nullable | Companies House number; null for universities and overseas entities |
| `name` | string | Current name |
| `ticker` | string, nullable | Display only |
| `index` | enum, nullable | FTSE All-Share, AIM, or none |
| `parent_org_id` | string, nullable | Links subsidiaries to their group |

**tenures**

One row per person, organisation and role spell, whether it's a directorship, a non-officer job or a degree.

| Column | Type | Notes |
| --- | --- | --- |
| `tenure_id` | string | Internal stable ID |
| `person_id`, `org_id` | string | The link |
| `role_type` | enum | Executive, chair, non-executive director, secretary, non-officer employee, student, unknown |
| `role_title` | string | Raw title as found |
| `start_date`, `end_date` | date | `end_date` null means still in post |
| `date_precision` | enum | Day, month, year or unknown |
| `known_from` | date | When this first became public, so past scores use only what was known then |
| `source_type` | enum | Registry, annual report, announcement, transcript, web |
| `source_refs` | list | Links or filing references for every fact |
| `flags` | list | E.g. nominee director or dormant company; used to filter during analysis |

**merges**

| Column | Type | Notes |
| --- | --- | --- |
| `merge_id` | string | Internal stable ID |
| `record_ids` | list | The records treated as one person |
| `method` | enum | Automatic or agent |
| `reasoning` | text | Why they were merged |
| `source_refs` | list | Evidence used |
| `status` | enum | Active or undone |

## Collecting the data

Collect as many people and as much history as possible, aiming for the whole Companies House register, then decide who to include during analysis. People and companies are flagged rather than dropped.

| Source | What it adds | Known limits |
| --- | --- | --- |
| [Companies House](https://developer-specs.company-information.service.gov.uk/streaming-api/resources/officersstream) | Directors and secretaries, with appointment and resignation dates, including at private companies and subsidiaries | Statutory officers only; [the API isn't suited to a complete pull](https://forum.companieshouse.gov.uk/t/api-officers-appointment-list/5148), so bulk data is needed |
| Annual reports | Executive committee members, bios, past employers, education | Unstructured; well over 1,000 companies to read |
| Regulatory announcements and press releases | Appointments, departures, and where new hires came from | Free text, often with little detail on dates |
| Earnings calls | Executives who speak, and mentions of their background | Availability for UK and AIM companies needs checking |
| Other online sources | Non-officer history, such as company pages and news | Variable quality; site terms need checking, and LinkedIn prohibits scraping |

Facts from press and online sources count the same as registry data once extracted, with the source kept for each fact.

Paid career data is a possible later investment. We start with free sources and measure how much career history they give us.

**Matching people to records**

An agent does web research to verify uncertain merges. Researching every possible match across the register wouldn't be practical, so the working assumptions are:

1. **Clear cases merge automatically**, on strong evidence such as name plus birth month and year or a shared company.
2. **The agent checks uncertain cases**, starting with those closest to listed companies.
3. **Inconclusive research leaves records separate.**
4. **Every agent merge keeps its links and reasoning**, so it can be checked or undone.

[Personal codes](https://www.creditsafe.com/gb/en/blog/business/companies-house-id-verification-changes.html) now tie verified people to their roles. We haven't confirmed that they appear in public data, so the plan doesn't depend on them.

**Checks still to do**

- [ ] Bulk access to officer data, and what it costs
- [ ] How much history is kept for dissolved companies; gaps here could make the past look better than it was
- [ ] Which listed companies are incorporated outside the UK and so sit outside the register
- [ ] Coverage of education and non-officer history in free sources

## Scoring

Each hire is treated as an endorsement, and prestige is solved across the whole network with a PageRank-style calculation. A company's score is then the average esteem of its team.

> _Diagram not included in this copy: prestige flow · one hire, from team and past organisations to company score. See the original Claude Doc._

1. **Build the graph as of a date**, using only rows whose `known_from` is on or before it. People and organisations are both nodes.
2. **Add hire links.** When someone starts a role, the team in post endorses them and their previous organisations, weighted by seniority.
3. **Add first-hand rehiring.** If someone on the hiring team overlapped with the new hire earlier, that link counts more. Overlap is proposed to count for more at smaller organisations and between closer roles, because sharing a 300,000-person employer says little.
4. **Fade links with age**, starting at a half-life of about 10 years.
5. **Solve for esteem** across all nodes, as below.
6. **Roll up to companies** as the seniority-weighted average of the team in post.
7. **Repeat monthly** back to where coverage is reliable.

```latex
x = (1 - d)\,b + d\,W(t)\,x
\qquad
M_c(t) = \frac{\sum_{p \in T(c,t)} r_p \, x_p}{\sum_{p \in T(c,t)} r_p}
```

Here x holds the esteem of every node; W(t) holds the faded, weighted links known at date t; d is the damping factor; and b is the starting tilt, which is uniform unless an outside prestige seed is tested later. T(c, t) is the team at company c on date t, and r\_p is the seniority weight.

Universities mostly receive endorsements and don't hire, so they need the standard PageRank treatment for nodes with few outgoing links. Plain co-tenure measures, such as how many of a team have worked together before, are reported alongside the score but don't feed it.

## Decisions and open items

The management review is finished apart from the items at the end of this section.

| Topic | Decision |
| --- | --- |
| Person score | Esteem from the network only; company performance is left out completely |
| Direction in the graph | Who hires from where, including first-hand rehiring; plain co-tenure is kept as a descriptive measure |
| Whose value counts when someone joins | The team in post on the join date, weighted by seniority |
| Prestige flow | Full loop: the hiring team endorses the person and their previous organisation, and the person carries prestige from where they've worked |
| Prestige anchor | Talent flow; follower counts dropped; outside prestige is an optional seed to test later |
| Universities | In the loop, treated the same as any employer |
| Link fade | Slow, starting at a half-life of about 10 years, to be varied when testing |
| Company score | Seniority-weighted average of the team in post, with CEO and chair counting most |
| History | Collect all available history, measure coverage by year, and calculate monthly scores back to where coverage is reliable |
| People and reach | As many as possible, aiming for the whole register; filter during analysis |
| Non-officer history | Capture public information on where someone worked, with the source kept for each fact |
| Press and online facts | Count the same as registry data once extracted |
| Name matching | An agent does web research to verify uncertain merges |
| Public display | Company scores only; person-level scores stay internal |

**Still open**

- [ ] Size adjustment for the company score, to be set during testing
- [ ] Seniority weights, and how much first-hand rehiring counts
- [ ] How to test the signal against outcomes, deferred until the score exists
- [ ] Name-matching assumptions, to be confirmed
