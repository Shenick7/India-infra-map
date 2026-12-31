Bharat Build open data
A Shenick Jain Product
https://bharatbuild.darshancalendar.workers.dev/open-data

Licence: Bharat Build’s own compilation is free to reuse under Creative Commons Attribution 4.0 (CC BY 4.0),
https://creativecommons.org/licenses/by/4.0/
Credit: Bharat Build — A Shenick Jain Product (bharatbuild.darshancalendar.workers.dev)

- Every row keeps its original source link. The original publishers’ terms still apply to their own material; the CC BY 4.0 licence covers only Bharat Build’s compilation, columns and own wording.
- Budget figures cite the Union Budget documents on indiabudget.gov.in (Ministry of Finance), figure by figure. That site asks to be acknowledged and that its content is not reproduced without its permission; the documents themselves are not copied here.
- Kochi Metro stations: Contains data provided by Kochi Metro Rail Limited, under its open data terms (https://kochimetro.org/opendata/TermsOfUse.pdf).
- Metro systems: most operators’ website terms do not allow their content to be copied, so that file holds only names, links and Bharat Build’s notes.
- Some project facts come from news or trade reports where no official figure was found. project-sources.csv marks each source official yes or no, and projects.csv gives each project a confidence level.
- Empty cell = not published or not verified by an official source. Nothing is filled in or estimated. Targets are what a source stated, not promises.

Suggested citation: Bharat Build — A Shenick Jain Product. Open data. https://bharatbuild.darshancalendar.workers.dev/open-data. Licensed under CC BY 4.0.

Format: CSV (RFC 4180), UTF-8 with byte order mark, CRLF line ends, header row. Text cells starting with = + - @ are prefixed with a single quote.

Files
-----

projects.csv — Projects
One row per tracked project: status, stage, authority, where it is, length, approved and revised cost with notes, original and latest stated targets, when it was last checked and how sure we are.
Rows: 45
Last checked: 2026-12-25
Columns: id, name, category, status, stage, authority, states, key_cities, length_km, approved_cost_crore, approved_cost_note, approved_cost_part_of_project_only, approved_cost_source_url, revised_cost_crore, revised_cost_note, revised_cost_part_of_project_only, revised_cost_source_url, original_target, original_target_year, latest_target, latest_target_year, last_verified, confidence, page_url, source_urls
Credit: Each row lists its own sources (source_urls). Costs and targets link to the source that states them.

project-sources.csv — Project sources
One row per source behind a project: what it is, who published it, when, its link, and whether it is an official (government, agency or lender) publication.
Rows: 73
Last checked: 2026-12-25
Columns: project_id, source_label, publisher, published, url, official
Credit: The publishers named in each row.

timeline.csv — Timeline
One row per dated milestone: things that happened (approvals, openings) and stated targets, kept apart by the kind column. A target is not a promise.
Rows: 66
Last checked: 2026-12-25
Columns: date, kind, project_id, project_name, milestone, source_publisher, source_url
Credit: The publisher named in each row.

delays.csv — Delays
One row per project whose latest stated target is later than its first stated target, both sourced. years_later is the latest target year minus the original one.
Rows: 5
Last checked: 2026-12-25
Columns: project_id, project_name, original_target, original_year, original_source_url, latest_target, latest_year, latest_source_url, years_later, stated_reason, reason_source_url
Credit: The sources linked in each row.

cost-changes.csv — Cost changes
One row per project with both a sourced approved cost and a sourced revised cost. The change columns are simple arithmetic on those two figures.
Rows: 3
Last checked: 2026-12-25
Columns: project_id, project_name, approved_crore, approved_note, approved_source_url, revised_crore, revised_note, revised_source_url, change_crore, change_pct
Credit: The sources linked in each row.

opening-dates.csv — Official opening dates
One row per opening date stated by an official source, as used by the countdown page. last_day_allowed is the last day the stated date allows ("by 2027" is 2027-12-31).
Rows: 4
Last checked: 2026-12-25
Columns: project_id, project_name, what, stated, last_day_allowed, precision, source_publisher, source_published, source_url, page_url
Credit: The official source linked in each row.

metro-length.csv — Metro length running, city by city
One row per city or region as the Union Government groups it: operational metro length in km, as printed. Delhi and its NCR cities come as one figure in the source.
Rows: 18
Last checked: 2026-12-28
Columns: id, city_or_region, states, operational_km, kind, as_on, source_url
Credit: Ministry of Housing and Urban Affairs (PIB), “Metro rail network across the country (Release ID 2355883)”.

metro-systems.csv — Metro systems running today
One row per metro system (and Namo Bharat): city, operator, the operator’s own website and timings page, what its website terms say about reuse, and how many lines Bharat Build lists for it.
Rows: 25
Last checked: 2026-12-31
Columns: id, city, state, system, kind, operator, website, timings_page, operator_reuse_terms, terms_url, lines_listed, page_url
Credit: Operators’ own websites, linked in each row. Line and station details are not in this file, because most operators’ terms do not allow them to be copied.

vande-bharat-launches.csv — Vande Bharat launches
One row per route in each Vande Bharat launch read in an official release, routes named exactly as the release names them.
Rows: 32
Last checked: 2026-12-20
Columns: date, event, route, source_publisher, source_title, source_date, source_url
Credit: The official release linked in each row (PIB and Lok Sabha).

kya-badla.csv — Kya badla: weekly changes
One row per change in each weekly edition: what changed, in Bharat Build’s own words with the figures as the release states them, the event date when the release gives one, and the official release.
Rows: 8
Last checked: 2026-12-31
Columns: edition_from, edition_to, checked_on, kind, title, summary, event_date, where, project_id, release_publisher, release_title, release_published, release_url, page_url
Credit: The official release linked in each row.

budget.csv — Union Budget figures for infrastructure
One row per figure: a whole-government total, a ministry (total or capital) or a named line, for one Budget column (actual, Budget Estimate or Revised Estimate), in ₹ crore as printed, with the document it is printed in. The Budget 2027-28 column is added on Budget day.
Rows: 152
Last checked: 2026-12-31
Columns: group, sector, row_id, name, demand_no, budget_column, crore, document, document_url
Credit: Union Budget documents, Ministry of Finance, Government of India (indiabudget.gov.in), cited figure by figure.

kochi-metro-stops.csv — Kochi Metro stations
One row per stop in Kochi Metro Rail Limited’s open data file: id, name in English, Malayalam and Hindi where given, location, and wheelchair boarding as coded in the file (1 = possible).
Rows: 25
Last checked: 2026-12-31
Columns: stop_id, name, name_ml, name_hi, lat, lon, wheelchair_boarding, page_url
Credit: Contains data provided by Kochi Metro Rail Limited. Source: https://kochimetro.org/open-data, terms: https://kochimetro.org/opendata/TermsOfUse.pdf.
