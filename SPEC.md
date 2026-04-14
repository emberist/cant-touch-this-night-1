# Task Decomposition: MiniPanel

## Overview
- **Source:** minipanel-requirements.md (Requirements Agent output)
- **Total Tasks:** 26
- **Phases:** 7
- **Parallelizable Tasks:** T2 ∥ T7, T13 ∥ T17, T15 ∥ T17, T18 ∥ T15, T20 ∥ T18, T22 ∥ T23, T24 ∥ T25 ∥ T26
- **Priority Tier Mapping:**
  - Tier 1 — Foundation (12 pts): Tasks 1–8
  - Tier 2 — MVP (10 pts): Tasks 9–12
  - Tier 3 — MMP (5 pts): Tasks 13–23
  - Tier 4 — Nice-to-have (3 pts): Tasks 24–26

## Dependency Graph

```
Phase 1 (Foundation):           T1 → T2 → T3 → T4 → T5 → T6
Phase 2 (App Shell + Data):     T7 (after T1)  →  T8 (after T5)
Phase 3 (Event Explorer):       T9 (after T5) → T10 (after T7, T9)
Phase 4 (Trends):               T11 (after T4, T5) → T12 (after T7, T11)
Phase 5 (Enhanced Analytics):   T13 (after T11) → T14 (after T12, T13)
                                T15 (after T11) → T16 (after T12, T15)
                                T17 (after T12)  — parallel with T13–T16
                                T18 (after T4, T5) → T19 (after T7, T18)
                                T20 (after T4, T5) → T21 (after T7, T20)
Phase 6 (Polish):               T22 | T23  (parallel, after all UI: T10, T12, T19, T21)
Phase 7 (Nice-to-haves):        T24 | T25 | T26  (parallel, after T12 and T19)
```

---

## Tasks

---

## Task 1: Project Setup and Application Shell

**Depends on:** None
**Estimated complexity:** Small

### Context
This is the foundation that every subsequent task builds on. After this task, the application starts with a single command, renders a page, and is ready for other tasks to add capabilities to it.

### What to Build
Set up a web application project that can start with a single documented command and serve a basic page. The application must support both a backend (for API endpoints) and a frontend (for UI) within a single project. It must run entirely locally on a single machine with no external services, API keys, or cloud infrastructure required. No user authentication is needed.

Include:
- A project README documenting the start command
- A code linting configuration so code quality can be checked
- A clear, organized project structure separating concerns (API, UI, shared logic)

### Acceptance Criteria
- [ ] The application starts with a single documented command
- [ ] A basic page renders in the browser without errors
- [ ] No external services, API keys, or cloud infrastructure are required
- [ ] A README exists documenting the start command
- [ ] A linting configuration exists and passes on the initial codebase
- [ ] The project has a clear, organized structure

### Validation Checks
1. **Behavioral check:** Running the documented start command launches the application and a page is accessible in the browser
2. **Behavioral check:** The page renders content without errors
3. **Existence check:** README exists with start command
4. **Existence check:** Linting configuration exists and passes cleanly
5. **Negative check:** No external service connections are attempted on startup

### Requirement References
- FR-16, FR-17, NR-04, NR-05, NFR-01, NFR-02, NFR-06, NFR-07, NFR-08

---

## Task 2: Core Data Contracts

**Depends on:** Task 1
**Parallel with:** Task 7
**Estimated complexity:** Small

### Context
Before building any storage or logic, we define the data contracts that represent MiniPanel's domain. Every subsequent task — storage, identity resolution, APIs, UI — will reference these contracts. Defining them upfront prevents downstream agents from inventing incompatible data shapes.

### What to Build
Define the data contracts for all core domain objects and API interfaces:

**Domain objects:**
- **Event** — identifier, event name, device identity (optional), user identity (optional), arbitrary key-value properties (strings, numbers, booleans), timestamp
- **Identity Mapping** — a permanent link between a device identity and a user identity, with a creation timestamp
- **User Profile** — aggregated view: user identity, all linked device identities, first seen timestamp, last seen timestamp, total event count

**API contracts:**
- Event ingestion: request shape (event name, optional device/user identity, optional timestamp, optional properties) and success/error response shapes
- Event query: query parameters (filter by event name, pagination with limit/offset), response shape (list of events with total count)
- Trends query: parameters (event name, measure type, date range, granularity, optional breakdown property, optional numeric property), response shape (array of named time series, each containing date-value pairs)
- Funnel query: request (array of 2–5 event names, date range), response (array of steps with counts and conversion rates)
- User search: query parameter, response (list of user profile summaries)
- User profile detail: response (full profile with identity cluster and paginated event list)

**Shared constants:**
- Default and maximum page sizes
- Default date range (30 days)
- Funnel step limits (min 2, max 5)
- Breakdown top-N limit (e.g., 10)
- Date range presets (7 days, 30 days, 90 days)

### Acceptance Criteria
- [ ] All domain object contracts are defined with strict typing (no loose or untyped fields)
- [ ] All API request/response contracts are defined
- [ ] Shared constants are defined
- [ ] Contracts are referenceable by other parts of the system
- [ ] The application still builds and starts without errors

### Validation Checks
1. **Existence check:** Contracts for Event, Identity Mapping, User Profile, and all API shapes exist
2. **Existence check:** Shared constants are defined with sensible defaults
3. **Regression check:** The application still starts without errors

### Requirement References
- Supports FR-01 through FR-42 (establishes data shapes used across all features)

---

## Task 3: Persistent Storage Schema

**Depends on:** Task 2
**Estimated complexity:** Small

### Context
Events and identity mappings must be stored persistently so they survive application restarts. This task creates the storage schema that all data operations depend on. The schema must support the query patterns needed by downstream features: filtering by event name, looking up by identity, ordering by timestamp, and aggregating by time bucket.

### What to Build
Create a persistent, embedded storage schema with two main structures:

**Events storage:**
- Stores: event name, device identity (nullable), user identity (nullable), properties (structured key-value data supporting strings, numbers, booleans), timestamp
- Must support efficient lookups by: event name, device identity, user identity, timestamp
- Must support sorting by timestamp (both ascending and descending)
- Must support counting and grouping by time periods (daily, weekly)

**Identity mapping storage:**
- Stores: device identity → user identity mapping, with creation timestamp
- Device identity must be unique (each device maps to exactly one user)
- Must support lookup by device identity (for resolving events)
- Must support lookup by user identity (for finding all devices belonging to a user)

Storage must be local and embedded — no external database servers. Data must survive application restarts.

### Acceptance Criteria
- [ ] Events can be inserted and queried
- [ ] Identity mappings can be inserted and queried
- [ ] A device identity can only map to one user identity (uniqueness enforced)
- [ ] Storage is local — no external services required
- [ ] Data persists across application restarts
- [ ] The application still starts without errors

### Validation Checks
1. **Behavioral check:** Inserting an event and querying for it returns the correct data
2. **Behavioral check:** Attempting to map the same device to two different users is prevented
3. **State check:** After restarting the application, previously stored events are still present
4. **Regression check:** The application still starts without errors

### Requirement References
- FR-04, FR-07, NR-04, NFR-01

---

## Task 4: Identity Resolution Engine

**Depends on:** Task 3
**Estimated complexity:** Medium

### Context
Identity resolution is described in the requirements as "the single most critical architectural decision." When anonymous events arrive with only a device identity, and later an event arrives carrying both a device identity and a user identity, the system must permanently link that device to that user and retroactively re-attribute all prior anonymous events. All read operations across the entire system must resolve through this mapping. This engine is used by every downstream feature.

### What to Build
Create the core identity resolution logic with these capabilities:

**Create a device→user mapping:**
- Given a device identity and a user identity, create a permanent mapping
- If the device is already mapped to a DIFFERENT user, reject the mapping (one device → one user only) but do not error catastrophically
- If the device is already mapped to the SAME user, treat as idempotent (no-op success)
- When a new mapping is created, retroactively update ALL prior events that have that device identity but no user identity — set their user identity to the newly linked user
- This must be atomic: the mapping creation and retroactive update must succeed or fail together

**Resolve a user identity from an event:**
- Given an event's device identity and/or user identity, return the "resolved" identity
- If the event has an explicit user identity, use it
- If the event only has a device identity, look up the identity map — if a mapping exists, return the mapped user identity; otherwise return null (anonymous)
- This is used on every read path

**Get an identity cluster:**
- Given a user identity, return all device identities linked to that user
- Used by the User Profiles feature

**Multiple devices → same user is allowed** (FR-11). Only the reverse (one device → multiple users) is prohibited.

### Acceptance Criteria
- [ ] A new device→user mapping can be created
- [ ] Creating a mapping retroactively attributes all prior anonymous events from that device to the user
- [ ] Attempting to map a device to a different user than its existing mapping is rejected
- [ ] Mapping the same device to the same user again is a no-op (idempotent)
- [ ] Resolving identity for a known device returns the mapped user
- [ ] Resolving identity for an unknown device returns null
- [ ] Resolving identity when a user identity is explicitly provided returns that user identity directly
- [ ] Multiple devices can map to the same user
- [ ] The identity cluster for a user returns all linked device identities

### Validation Checks
1. **State check:** Insert 3 events with device-A and no user identity. Create mapping device-A → user-1. Query events for user-1 — all 3 events should now be attributed to user-1
2. **State check:** Create mapping device-A → user-1, then create mapping device-B → user-1. Getting the identity cluster for user-1 returns both device-A and device-B
3. **Negative check:** After mapping device-A → user-1, attempting to map device-A → user-2 is rejected. The original mapping remains intact
4. **Behavioral check:** Resolving identity for device-A (after mapping) returns user-1. Resolving identity for an unmapped device returns null
5. **Regression check:** The application still starts without errors

### Requirement References
- FR-07, FR-08, FR-09, FR-10, FR-11, NR-02

---

## Task 5: Event Ingestion API

**Depends on:** Task 4
**Estimated complexity:** Small

### Context
This is the primary write path into MiniPanel. External applications send events to this API. It validates input, persists the event, and triggers identity resolution when both identifiers are present. The Event Explorer and all analytics features depend on events existing in the system.

### What to Build
Create a network API endpoint that accepts events for ingestion:

**Input:** An event payload containing:
- `event_name` (required, string)
- `device_id` (optional, string)
- `user_id` (optional, string)
- At least one of `device_id` or `user_id` must be provided
- `timestamp` (optional — if omitted, use current server time)
- `properties` (optional — arbitrary key-value pairs with string, number, or boolean values)

**Behavior:**
- Validate required fields. If `event_name` is missing, return a clear error. If both `device_id` and `user_id` are missing, return a clear error.
- Persist the event to storage.
- If BOTH `device_id` and `user_id` are present, trigger identity resolution to create/confirm the device→user mapping. If the mapping is conflicting, still persist the event but do not create the conflicting mapping.
- Return a success response with the new event's identifier.

### Acceptance Criteria
- [ ] A valid event (name + at least one identity) is accepted and persisted
- [ ] The event's identifier is returned on success
- [ ] An event missing `event_name` is rejected with a clear error message
- [ ] An event missing both `device_id` and `user_id` is rejected with a clear error message
- [ ] An event with only `device_id` (no `user_id`) is accepted
- [ ] An event with only `user_id` (no `device_id`) is accepted
- [ ] An event without a timestamp receives the current server time
- [ ] An event with both identities triggers identity mapping creation
- [ ] Properties are stored and retrievable
- [ ] Events survive application restarts

### Validation Checks
1. **Behavioral check:** Sending a valid event payload returns a success response with an event identifier
2. **Behavioral check:** Sending an event without `event_name` returns an error indicating the field is required
3. **Behavioral check:** Sending an event without any identity returns an error indicating at least one is required
4. **State check:** After sending an event and restarting the application, the event is still present in storage
5. **State check:** Sending an event with both `device_id` and `user_id` creates an identity mapping
6. **Negative check:** Valid events are not affected by rejected invalid events

### Requirement References
- FR-01, FR-02, FR-03, FR-04, FR-05, FR-06, NR-01

---

## Task 6: Identity Resolution Automated Test

**Depends on:** Task 5
**Estimated complexity:** Small

### Context
The requirements mandate at least one automated test verifying identity resolution (NFR-03). This is a hard requirement and is explicitly scored during hackathon evaluation. The test must verify the full flow: anonymous events → linking event → retroactive attribution → query correctness.

### What to Build
Create automated tests that verify identity resolution behavior:

**Test 1 — Retroactive attribution:**
- Start with a clean state
- Insert several events with a device identity only (anonymous)
- Trigger identity resolution by creating a device→user mapping
- Verify that all prior anonymous events are now attributed to the user
- Verify that querying by user identity returns all events (the previously anonymous ones + any new ones)

**Test 2 — Multiple devices, same user:**
- Insert events for device-A and events for device-B, both anonymous
- Map device-A to user-Z and device-B to user-Z
- Verify that querying for user-Z returns events from both devices
- Verify the identity cluster for user-Z contains both devices

**Test 3 — Conflicting mapping rejection:**
- Map device-X to user-Y
- Attempt to map device-X to a different user
- Verify the attempt is rejected/ignored
- Verify the original mapping (device-X → user-Y) is still intact

**Test 4 — Identity resolution on read path:**
- Create a mapping for a device
- Verify that resolving the identity for that device returns the correct user
- Verify that resolving an unmapped device returns null
- Verify that when an explicit user identity is provided, it takes precedence

Include a test runner configuration and a script to execute tests.

### Acceptance Criteria
- [ ] A test runner is configured and tests can be executed with a single command
- [ ] All 4 tests pass
- [ ] Tests verify retroactive attribution (anonymous → identified)
- [ ] Tests verify multi-device to same user
- [ ] Tests verify conflicting mapping rejection
- [ ] Tests verify identity resolution on read path
- [ ] Each test starts with a clean state (test isolation)

### Validation Checks
1. **Behavioral check:** Running the test command executes all tests and they pass
2. **Existence check:** At least one automated test exists that verifies identity resolution
3. **Regression check:** The application still builds and starts without errors

### Requirement References
- NFR-03, AC-04, AC-05, AC-06

---

## Task 7: Navigation and Page Structure

**Depends on:** Task 1
**Parallel with:** Task 2
**Estimated complexity:** Small

### Context
MiniPanel is a web application with four main areas. This task creates the navigation structure and placeholder pages so that subsequent UI tasks can fill in the actual content. After this task, users can navigate between all sections.

### What to Build
Create a navigation system and page structure for the application's four main areas:

- **Event Explorer** — for browsing raw events
- **Insights** — for trend analysis and charts
- **Funnels** — for funnel/conversion analysis
- **Users** — for user profile lookup

Requirements:
- A persistent navigation element (sidebar or top bar) visible on all pages, with links to each section
- The currently active section should be visually indicated
- A "MiniPanel" title/brand visible in the navigation
- Each section has a placeholder page with its name displayed
- The root/home URL should direct users to the Event Explorer
- Clean, professional visual design

### Acceptance Criteria
- [ ] Navigation is visible on all pages
- [ ] Clicking each navigation link routes to the correct page
- [ ] The active page is visually indicated in the navigation
- [ ] All 4 placeholder pages render their section name
- [ ] The root URL directs to the Event Explorer
- [ ] The layout is clean and professional

### Validation Checks
1. **Behavioral check:** Navigating to each section URL renders the correct placeholder page
2. **Behavioral check:** The navigation highlights the current section
3. **Behavioral check:** The root URL redirects or renders the Event Explorer
4. **Existence check:** All 4 section pages exist and render content
5. **Regression check:** The application still starts without errors

### Requirement References
- FR-16, AC-08

---

## Task 8: Sample Data Generator

**Depends on:** Task 5 (event ingestion and identity resolution must work)
**Estimated complexity:** Medium

### Context
The hackathon requires that MiniPanel ships with realistic sample data so judges can immediately explore all features. Without sample data, the Event Explorer, Trends, Funnels, and User Profiles pages would all be empty. The data must demonstrate identity resolution scenarios and include varied distributions.

### What to Build
Create a mechanism to populate MiniPanel with realistic sample data. The generator must produce:

**Volume and variety:**
- At least 5 distinct event types: e.g., "Page Viewed", "Button Clicked", "Signup Started", "Signup Completed", "Purchase Completed", "Feature Used"
- At least 50 resolved users (users with a user identity, either directly or via identity resolution)
- At least 10,000 events spread over 30 days

**Distribution (non-uniform):**
- Some users are much more active than others (power law / Pareto — ~20% of users generate ~80% of events)
- Some event types are much more common than others ("Page Viewed" most common, "Purchase Completed" rarest)
- More events on weekdays, fewer on weekends
- Varied timestamps throughout each day

**Identity resolution scenarios:**
- ~35 users who start as anonymous (device identity only) and later become identified (an event links their device to a user identity)
- ~10 users with multiple devices (2–3 devices each) that all resolve to the same user identity
- ~10 users who remain permanently anonymous (device identity only, never identified)

**Properties:**
- String properties: page names (/home, /pricing, /docs), button labels (Sign Up, Learn More), plan types (free, pro, enterprise), feature names
- Numeric properties: purchase amounts (range 10–500), durations in seconds
- Each event type has an appropriate mix of property types

**Behavior:**
- The generator should be callable (via an API endpoint or on first startup when the database is empty)
- Calling it should clear existing data and regenerate (idempotent)
- It must use the identity resolution system to create the device→user mappings (not bypass it)

### Acceptance Criteria
- [ ] After generation, the database contains ≥10,000 events
- [ ] At least 5 distinct event types exist
- [ ] At least 50 resolved users exist
- [ ] Events span 30 days with non-uniform distribution
- [ ] Data includes anonymous→identified users, multi-device users, and permanently anonymous users
- [ ] Events include both string and numeric properties
- [ ] Identity resolution mappings are created for all appropriate device→user pairings
- [ ] An empty database auto-populates on first application start (or the generator is trivially callable)
- [ ] The generator is idempotent — calling it again resets and regenerates

### Validation Checks
1. **State check:** After seeding, querying the count of events returns ≥10,000
2. **State check:** Distinct event type count is ≥5
3. **State check:** Distinct resolved user count is ≥50
4. **State check:** Identity mappings exist (≥35 device→user mappings)
5. **State check:** Events span at least 25 distinct dates
6. **Behavioral check:** Properties on events include both string and numeric values
7. **Regression check:** The application still starts without errors after seeding

### Requirement References
- FR-12, FR-13, FR-14, FR-15, AC-07

---

## Task 9: Event Explorer API

**Depends on:** Task 5
**Estimated complexity:** Small

### Context
The Event Explorer needs an API to retrieve events for browsing. Users need to see events in reverse chronological order, filter by event name, and paginate through large volumes without loading everything at once.

### What to Build
Create an API endpoint that returns events for browsing:

**Query capabilities:**
- Return events in reverse chronological order (newest first)
- Filter by event name (optional)
- Paginate with limit and offset (default page size from constants, maximum enforced)
- Return total count of matching events (for pagination UI)

**Response per event:**
- Event identifier, event name, device identity, user identity, a "resolved identity" (the effective user after identity resolution), properties (as structured data, not raw storage format), and timestamp

**Also provide:** An endpoint or mechanism to retrieve the list of all distinct event names in the system (needed for the filter dropdown in the UI).

### Acceptance Criteria
- [ ] Events are returned in reverse chronological order
- [ ] Each event includes a resolved identity field (identity resolution applied on read)
- [ ] Filtering by event name returns only matching events
- [ ] Pagination works correctly (limit and offset)
- [ ] Total count is returned alongside the event list
- [ ] Properties are returned as structured data
- [ ] A list of distinct event names is available
- [ ] Default page size and maximum page size are enforced

### Validation Checks
1. **Behavioral check:** Querying events without filters returns them newest-first
2. **Behavioral check:** Querying with an event name filter returns only events of that type
3. **Behavioral check:** Requesting page 2 (with offset) returns different events than page 1
4. **Behavioral check:** Querying distinct event names returns the expected list
5. **State check:** Events with identity mappings include the resolved user identity in the response
6. **Regression check:** The application still starts without errors

### Requirement References
- FR-18, FR-19, FR-20, FR-21

---

## Task 10: Event Explorer UI

**Depends on:** Task 7, Task 9
**Estimated complexity:** Medium

### Context
The Event Explorer is where developers and analysts browse raw event data. It's the first view users see when they open MiniPanel. It needs to display events clearly with all relevant fields, allow filtering by event name, and handle large volumes with pagination.

### What to Build
Replace the Event Explorer placeholder page with a full browsing interface:

**Event display:**
- A table or list showing events with columns: timestamp (formatted readably, e.g., "Apr 14, 2026 3:42 PM"), event name (with a visual indicator like a colored badge), identity (resolved user identity when available, device identity with an "anonymous" indicator when not), and properties (key-value pairs, truncated if there are many)
- Alternating row backgrounds or dividers for readability

**Filtering:**
- A dropdown or selector at the top populated with all distinct event names from the system
- An "All Events" option to remove the filter
- Selecting an event name re-fetches the list showing only that event type

**Pagination:**
- Current page indicator (e.g., "Showing 1–50 of 10,432")
- Previous and Next page buttons
- Previous is disabled on the first page, Next on the last page

**Loading state:**
- A loading indicator while data is being fetched

### Acceptance Criteria
- [ ] Events display in a table with timestamp, event name, identity, and properties
- [ ] Events are in reverse chronological order
- [ ] Event name filter dropdown is populated and functional
- [ ] Pagination displays page info and navigates correctly
- [ ] Resolved identity is shown (user when available, anonymous device when not)
- [ ] Properties are displayed readably
- [ ] A loading indicator appears while data is fetching
- [ ] The page looks clean and professional

### Validation Checks
1. **Behavioral check:** Opening the Event Explorer shows a table of events with all specified columns
2. **Behavioral check:** Selecting an event name from the filter updates the displayed events
3. **Behavioral check:** Clicking Next shows the next page of events; clicking Previous returns
4. **Behavioral check:** Page count info updates correctly when filtering
5. **Regression check:** Navigation to other sections still works

### Requirement References
- FR-18, FR-19, FR-20, FR-21, AC-09

---

## Task 11: Trends Query API

**Depends on:** Task 4, Task 5
**Estimated complexity:** Medium

### Context
The Trends API powers the Insights page — MiniPanel's core analytics view. It computes event volume over time, grouped by day or week, with support for total event count and unique user count. The unique user count must use resolved identities — this is where identity resolution proves its value, ensuring a user with multiple devices counts as one person.

### What to Build
Create an API endpoint that computes event trends over time:

**Input parameters:**
- Event name (required)
- Measure: "total events" or "unique users" (default: total events)
- Date range: start date and end date (default: last 30 days)
- Granularity: "daily" or "weekly" (default: daily)

**Computation:**
- For "total events": count events matching the event name, grouped by time bucket (day or week), within the date range
- For "unique users": count DISTINCT resolved identities (after identity resolution) per time bucket. A user with multiple devices who all resolve to the same identity counts as ONE user.
- Fill in time gaps: if a day/week has no events, include it with a value of 0 (no gaps in the series)

**Response:**
- An array of one or more named series, each containing date-value pairs
- Series name defaults to the event name

### Acceptance Criteria
- [ ] Returns a daily time series for "total events" measure
- [ ] Returns a daily time series for "unique users" measure
- [ ] Unique user count uses resolved identities (a user with 2 devices counts as 1)
- [ ] Weekly granularity groups events into weeks
- [ ] Date range filtering works correctly
- [ ] Missing dates/weeks are filled with value 0 (no gaps)
- [ ] Defaults to last 30 days, daily granularity
- [ ] Invalid or missing parameters return appropriate errors

### Validation Checks
1. **Behavioral check:** Querying total events for a known event name returns a series with daily values
2. **Behavioral check:** Querying unique users returns values that are ≤ total event counts for the same dates (fewer unique users than events is expected)
3. **Behavioral check:** Switching to weekly granularity returns fewer data points with larger values
4. **State check:** The series contains entries for every day in the date range (no gaps)
5. **Regression check:** The application still starts without errors

### Requirement References
- FR-22, FR-23, FR-24, FR-25, FR-26

---

## Task 12: Trends Chart UI (Insights Page)

**Depends on:** Task 7, Task 11
**Estimated complexity:** Medium

### Context
The Insights page is MiniPanel's primary analytics interface. Users select an event type, choose a measure, set a date range and granularity, and see a time series chart. This is where MiniPanel starts feeling like a real analytics product.

### What to Build
Replace the Insights placeholder page with a full trends analysis interface:

**Controls:**
- **Event selector:** Dropdown populated with all distinct event names from the system. Required.
- **Measure selector:** Toggle or button group for "Total Events" and "Unique Users"
- **Date range picker:** Preset buttons for "Last 7 days", "Last 30 days", "Last 90 days", plus custom date inputs for start and end dates. Default: Last 30 days.
- **Granularity toggle:** "Daily" and "Weekly" options. Default: Daily.

**Chart:**
- A time series line chart displaying the trend data
- X-axis: dates (formatted readably). Y-axis: values.
- Tooltip showing exact values on hover
- Responsive — fills available width
- Clean styling with grid lines and formatted axis labels

**Behavior:**
- Selecting an event and adjusting controls fetches new data and updates the chart
- Loading indicator while chart data is loading
- Default view on page load: last 30 days, daily, total events (prompt user to select an event)

### Acceptance Criteria
- [ ] Event selector is populated with event names from the database
- [ ] Selecting an event displays a time series chart
- [ ] "Total Events" and "Unique Users" measures produce visibly different values
- [ ] Date range presets (7d, 30d, 90d) work
- [ ] Custom date range inputs work
- [ ] Daily and weekly granularity toggle works
- [ ] Chart has proper axis labels, tooltips, and grid
- [ ] Loading indicator displays while data is loading
- [ ] Default view is last 30 days, daily

### Validation Checks
1. **Behavioral check:** Selecting an event renders a line chart with daily data points
2. **Behavioral check:** Switching to "Unique Users" changes the chart values
3. **Behavioral check:** Clicking "Last 7 days" shows fewer data points than "Last 30 days"
4. **Behavioral check:** Switching to "Weekly" produces fewer, aggregated data points
5. **Regression check:** Navigation to other sections still works

### Requirement References
- FR-22, FR-23, FR-24, FR-25, FR-26, AC-10

---

## Task 13: Numeric Property Aggregation API

**Depends on:** Task 11
**Parallel with:** Task 17
**Estimated complexity:** Small

### Context
Beyond counting events and unique users, analysts need to aggregate numeric properties — e.g., sum of purchase amounts for revenue, average session duration for engagement. The system must detect which properties are numeric and must not offer numeric aggregations for string properties.

### What to Build
Extend the trends query API to support numeric property aggregations:

**New measure types:** sum, average, minimum, maximum
- When one of these is selected, a property name parameter is also required
- The system aggregates the specified property's numeric values per time bucket
- If the property parameter is missing for a numeric measure, return an error

**Property metadata endpoint:**
- Create a way to retrieve all distinct property keys for a given event type, along with their detected data type ("string" or "number")
- Detection: sample property values from the data. If values are numeric, classify as "number"; otherwise "string"
- This enables the UI to only show numeric aggregation options for numeric properties

### Acceptance Criteria
- [ ] Trends API accepts sum, average, min, and max measures with a property parameter
- [ ] Sum of a numeric property returns correct daily/weekly totals
- [ ] Average, min, and max return correct values
- [ ] Missing property parameter for numeric measures returns an error
- [ ] A property metadata endpoint returns property keys with their detected types
- [ ] Numeric properties are correctly detected as "number"
- [ ] String properties are correctly detected as "string"

### Validation Checks
1. **Behavioral check:** Querying sum of a known numeric property (e.g., purchase amount) returns a series with plausible values
2. **Behavioral check:** Querying average of the same property returns different (lower) values than sum
3. **Negative check:** Querying sum without specifying a property returns an error
4. **Behavioral check:** The property metadata for an event type correctly classifies string and numeric properties
5. **Regression check:** Existing total_events and unique_users measures still work unchanged

### Requirement References
- FR-27, FR-28, NR-03

---

## Task 14: Insights UI — Numeric Aggregation Controls

**Depends on:** Task 12, Task 13
**Estimated complexity:** Small

### Context
With the numeric aggregation API ready, the Insights page needs UI controls for selecting sum/average/min/max measures and choosing which numeric property to aggregate. The UI must enforce NR-03: no numeric aggregations for string properties.

### What to Build
Extend the Insights page measure selector:

- Add measure options: Sum, Average, Min, Max (in addition to existing Total Events and Unique Users)
- When Sum/Average/Min/Max is selected, show an additional **property dropdown**
- The property dropdown is populated from the property metadata endpoint and only shows properties detected as numeric
- When the selected event has no numeric properties, the numeric measure options should be disabled or hidden
- Selecting a numeric measure + property updates the chart

### Acceptance Criteria
- [ ] All 6 measure options are available (Total Events, Unique Users, Sum, Avg, Min, Max)
- [ ] Selecting a numeric measure reveals a property dropdown
- [ ] The property dropdown only shows numeric properties
- [ ] Selecting a numeric measure + property updates the chart with the correct data
- [ ] String properties do not appear as options for numeric aggregation
- [ ] Switching back to Total Events or Unique Users hides the property dropdown

### Validation Checks
1. **Behavioral check:** Selecting "Sum" reveals a property dropdown with only numeric properties listed
2. **Behavioral check:** Selecting a numeric property updates the chart with aggregated values
3. **Negative check:** String properties are not shown in the numeric property dropdown
4. **Regression check:** Total Events and Unique Users measures still work as before

### Requirement References
- FR-27, FR-28, NR-03, AC-11

---

## Task 15: Property Breakdown API

**Depends on:** Task 11
**Parallel with:** Task 17, Task 18
**Estimated complexity:** Small

### Context
Breakdowns let analysts split any trend by a property value — e.g., see "Page Viewed" trends broken down by page name to understand which pages drive the most traffic. The API returns multiple time series (one per property value), limited to the top values for readability.

### What to Build
Extend the trends query API to support breakdowns:

- Accept an optional "breakdown by" parameter (a property key name)
- When provided:
  1. Identify the top N values for that property (within the date range and event filter). N comes from the shared constants (breakdown top-N limit).
  2. For each top value, compute the same trend query but filtered to that property value.
  3. Group all remaining values into an "Other" series.
  4. Return multiple named series (one per property value, plus "Other").
- Breakdowns must work with ALL measure types: total events, unique users, sum, average, min, max
- When no breakdown parameter is provided, behavior is unchanged (single series)

### Acceptance Criteria
- [ ] Specifying a breakdown property returns multiple named series
- [ ] Each series is named after the property value it represents
- [ ] Top N values are shown individually, remainder grouped as "Other"
- [ ] Breakdowns work with total events measure
- [ ] Breakdowns work with unique users measure
- [ ] Breakdowns work with numeric aggregation measures
- [ ] Without a breakdown parameter, the response is unchanged (single series)

### Validation Checks
1. **Behavioral check:** Breaking down "Page Viewed" by a page name property returns multiple series named after page values
2. **Behavioral check:** Each series covers the same date range
3. **Behavioral check:** An "Other" series appears if there are more values than the top-N limit
4. **Regression check:** Querying without a breakdown parameter still returns a single series

### Requirement References
- FR-31, FR-32, FR-33

---

## Task 16: Insights UI — Property Breakdown Controls

**Depends on:** Task 12, Task 15
**Estimated complexity:** Small

### Context
With the breakdown API ready, the Insights page needs a "Break down by" selector and the chart must support rendering multiple colored series with a legend.

### What to Build
Extend the Insights page:

**New control:**
- A "Break down by" dropdown below the existing controls
- Populated from the property metadata endpoint — shows all property keys for the selected event (both string and numeric)
- Includes a "None" option to disable breakdown

**Chart enhancements:**
- Support rendering multiple series simultaneously (one per breakdown value)
- Each series gets a distinct color from a consistent palette
- A legend shows series names and their corresponding colors
- Tooltip shows values for all series on the hovered date
- Multiple series should work whether the chart is a line, bar, or area chart

### Acceptance Criteria
- [ ] "Break down by" dropdown appears and is populated with property keys
- [ ] Selecting a property renders multiple colored series on the chart
- [ ] A legend shows property value names with corresponding colors
- [ ] Selecting "None" reverts to a single series
- [ ] Tooltip shows all series values on hover
- [ ] Breakdowns work with all measure types

### Validation Checks
1. **Behavioral check:** Selecting a breakdown property renders multiple distinct series on the chart
2. **Behavioral check:** A legend is visible showing series names and colors
3. **Behavioral check:** Hovering shows a tooltip with values for each series
4. **Behavioral check:** Selecting "None" returns to single-series view
5. **Regression check:** The chart still works correctly without a breakdown selected

### Requirement References
- FR-31, FR-32, AC-12

---

## Task 17: Chart Type Switcher

**Depends on:** Task 12
**Parallel with:** Task 13, Task 15
**Estimated complexity:** Small

### Context
Analysts need to view data in different chart formats. Line charts are best for trends, bar charts for comparing discrete periods, and at least one additional chart type is required. The system should default to a sensible chart type.

### What to Build
Add a chart type switcher to the Insights page:

- Three chart type options: Line, Bar, and one additional type (e.g., Area)
- Default: Line chart (best for time series)
- Switching chart type changes the visualization while keeping the same data
- All chart types must work with single and multiple series (breakdowns)
- Consistent colors, tooltips, and legend across all chart types
- The system should choose sensible defaults (line for time series)

### Acceptance Criteria
- [ ] Three chart type options are available
- [ ] Switching chart type changes the visualization
- [ ] All chart types display data correctly with proper axes and labels
- [ ] All chart types work with breakdown series (multiple series)
- [ ] Default is line chart
- [ ] Tooltips and legend work across all chart types

### Validation Checks
1. **Behavioral check:** Clicking each chart type option changes the visualization style
2. **Behavioral check:** Data values remain the same across chart types
3. **Behavioral check:** Multiple series (from breakdowns) render correctly in all chart types
4. **Regression check:** Default chart type is line

### Requirement References
- FR-29, FR-30

---

## Task 18: Funnel Analysis API

**Depends on:** Task 4, Task 5
**Parallel with:** Task 15, Task 20
**Estimated complexity:** Medium

### Context
Funnels show how users progress through a sequence of events — e.g., what percentage of users who viewed a page eventually completed a purchase. The funnel must use resolved identities so cross-device/cross-session users count as one person, and must respect event timestamp ordering.

### What to Build
Create an API endpoint for funnel analysis:

**Input:**
- An ordered array of 2–5 event names (the funnel steps)
- Date range (start and end date)

**Computation:**
- Identify all unique resolved users who performed step 1 within the date range
- For each subsequent step, check how many of those users also performed that event AFTER their previous step (timestamp ordering respected)
- A user who performed step 1 anonymously on one device and step 2 after identification on another device should count as ONE user progressing through the funnel (identity resolution applied)

**Response per step:**
- Step number, event name, count of users who reached this step, conversion rate from the previous step (percentage), overall conversion rate from step 1 (percentage)
- Step 1 has 100% conversion rate (it's the entry point)
- Overall conversion: percentage from step 1 to the final step

**Validation rules:**
- Reject requests with fewer than 2 or more than 5 steps
- Reject requests with missing or invalid date range

### Acceptance Criteria
- [ ] Accepts 2–5 funnel steps and a date range
- [ ] Returns conversion rates between each consecutive step pair
- [ ] Returns overall conversion rate (step 1 to last step)
- [ ] Step order is respected by timestamp (step 2 must occur after step 1 for same user)
- [ ] Uses resolved identities (cross-device users count as one person)
- [ ] Rejects requests with fewer than 2 or more than 5 steps
- [ ] Step 1 count reflects unique resolved users who performed that event
- [ ] Counts decrease or stay equal from one step to the next (no step has more users than the previous)

### Validation Checks
1. **Behavioral check:** A 3-step funnel returns 3 steps with decreasing or equal counts
2. **Behavioral check:** Conversion rates are between 0 and 100
3. **Behavioral check:** Overall conversion for the last step equals the product of step-to-step rates
4. **Negative check:** A request with 1 step is rejected. A request with 6 steps is rejected
5. **State check:** A user who starts anonymously on device-A and converts after identification still counts as one user through the funnel
6. **Regression check:** The application still starts without errors

### Requirement References
- FR-34, FR-35, FR-36, FR-37, FR-38, AC-13

---

## Task 19: Funnel Analysis UI

**Depends on:** Task 7, Task 18
**Estimated complexity:** Medium

### Context
The Funnels page lets growth managers define a sequence of events and visualize where users drop off. The UI needs a step builder and a visual funnel showing conversion at each stage.

### What to Build
Replace the Funnels placeholder page with a full funnel analysis interface:

**Step builder:**
- Start with 2 empty step slots
- Each slot is a dropdown populated with all distinct event names
- "Add Step" button (up to 5 maximum)
- "Remove" button on each step (down to 2 minimum)

**Controls:**
- Date range picker (reuse or match the same pattern as the Insights page — presets + custom)
- "Analyze" button to run the funnel query

**Funnel visualization:**
- A visual representation showing the funnel steps with decreasing width/size to represent drop-off
- Each step shows: event name, user count, conversion rate from the previous step
- Conversion rate labels between steps (e.g., "30% converted")
- Overall conversion rate displayed prominently

**States:**
- Loading indicator during computation
- Prompt to define steps before analysis is run

### Acceptance Criteria
- [ ] Users can select 2–5 events as funnel steps
- [ ] "Add Step" adds a new step (up to 5)
- [ ] "Remove" removes a step (down to 2)
- [ ] Event dropdowns are populated from the database
- [ ] Clicking "Analyze" displays funnel results
- [ ] Funnel visualization clearly shows drop-off at each step
- [ ] Conversion rates are displayed between steps
- [ ] Overall conversion rate is displayed
- [ ] Date range selector works
- [ ] Loading indicator shows during computation

### Validation Checks
1. **Behavioral check:** Defining 3 steps and clicking Analyze renders a funnel visualization
2. **Behavioral check:** The funnel bars/segments decrease in size from first to last step
3. **Behavioral check:** Adding a 4th step adds a new dropdown; removing a step removes it
4. **Behavioral check:** Conversion rate labels are visible between steps
5. **Regression check:** Navigation to other sections still works

### Requirement References
- FR-34, FR-35, FR-36, AC-13

---

## Task 20: User Profiles API

**Depends on:** Task 4, Task 5
**Parallel with:** Task 18
**Estimated complexity:** Small

### Context
User Profiles let support leads investigate individual user journeys. The API needs to search for users by identity, return their complete event history including anonymous events merged via identity resolution, and expose the identity cluster.

### What to Build
Create API endpoints for user search and profile retrieval:

**User search:**
- Accepts a search query string
- Searches for matches across user identities and device identities
- Returns a list of matching user profiles (summary: user identity or device identity for anonymous users, event count, last seen timestamp)
- Limit results to a reasonable number (e.g., 20)

**User profile detail:**
- Given a user identity, returns the full profile:
  - Identity cluster: the user identity and all linked device identities
  - First seen and last seen timestamps
  - Total event count
  - Full event list in chronological order (oldest first — this is a timeline)
  - Events include ALL events: from all linked devices, including anonymous events attributed via identity resolution
  - Event pagination (limit/offset) for users with many events

### Acceptance Criteria
- [ ] Search by user identity (e.g., email) returns matching profiles
- [ ] Search by device identity returns matching profiles
- [ ] Profile detail returns the identity cluster (user identity + all linked device identities)
- [ ] Profile includes first seen and last seen timestamps
- [ ] Profile includes all events from all linked devices in chronological order
- [ ] Anonymous events merged via identity resolution are included
- [ ] Event pagination works for users with many events

### Validation Checks
1. **Behavioral check:** Searching for a known user identity returns their profile summary
2. **Behavioral check:** The profile detail includes the identity cluster with all linked devices
3. **State check:** A user who was identified via identity resolution has their pre-identification anonymous events included in the profile
4. **Behavioral check:** Events are in chronological order (oldest first)
5. **Regression check:** The application still starts without errors

### Requirement References
- FR-39, FR-40, FR-41, FR-42

---

## Task 21: User Profiles UI

**Depends on:** Task 7, Task 20
**Estimated complexity:** Medium

### Context
The User Profiles page is where support leads investigate individual users. They search by identity, see the user's complete event history as a timeline, and see which devices are linked. This is where identity resolution becomes directly visible.

### What to Build
Replace the Users placeholder page with a user search and profile interface:

**Search page:**
- Search input at the top (search by email, user ID, or device ID)
- Results list showing matching users with: user identity (or device identity for anonymous users), event count, last seen date
- Clicking a user navigates to their profile detail

**Profile detail page:**
- **Identity cluster section:** Displays the user identity and all linked device identities as visual badges or pills
- **Metadata:** First seen date, last seen date, total event count
- **Event timeline:** A chronological list of all events attributed to this user
  - Each event shows: timestamp, event name (with visual indicator), properties, and which device the event came from
  - Visual timeline with connecting elements between events
  - "Load more" pagination for users with many events

### Acceptance Criteria
- [ ] Search input finds users by email/user identity and by device identity
- [ ] Search results show identity, event count, and last seen
- [ ] Clicking a user opens their profile detail
- [ ] Profile shows identity cluster (user identity + all device identities)
- [ ] Profile shows first seen and last seen timestamps
- [ ] Event timeline shows all events in chronological order
- [ ] Timeline includes events from all linked devices
- [ ] Each event shows timestamp, event name, properties, and source device
- [ ] "Load more" works for users with many events

### Validation Checks
1. **Behavioral check:** Typing a user email in search returns matching results
2. **Behavioral check:** Clicking a result navigates to the profile detail page
3. **Behavioral check:** The identity cluster shows the user identity and all linked device IDs
4. **Behavioral check:** The event timeline shows events in chronological order with all relevant fields
5. **Regression check:** Navigation to other sections still works

### Requirement References
- FR-39, FR-40, FR-41, FR-42, AC-14

---

## Task 22: Empty States, Loading Indicators, and Error Handling

**Depends on:** Task 10, Task 12, Task 19, Task 21 (all UI pages exist)
**Parallel with:** Task 23
**Estimated complexity:** Small

### Context
The hackathon scoring evaluates UI quality. The application must never show blank pages, raw error dumps, or broken layouts. Every view needs proper empty states, loading indicators, and user-friendly error messages.

### What to Build
Add consistent state handling across all pages:

**Empty states:**
- Every page that displays data should show a helpful empty state message when no data is available
- Empty states should be informative (e.g., "No events found. Try adjusting your filters." or "Select an event to view trends.")
- Empty states should not look like errors or broken layouts

**Loading indicators:**
- Every page that fetches data should show a loading indicator during the fetch
- Loading indicators should be visually consistent across all pages

**Error handling:**
- All data fetch failures should be caught and displayed as user-friendly error messages
- Error messages should include a retry option where applicable
- No raw error dumps, stack traces, or blank pages should ever be visible to the user

### Acceptance Criteria
- [ ] Every page shows a loading indicator while data is fetching
- [ ] Every page shows an appropriate empty state when no data exists
- [ ] API errors are displayed as user-friendly messages (not raw dumps)
- [ ] Error states include a retry option where applicable
- [ ] No blank pages exist in any state (loading, empty, error, or data present)
- [ ] Empty/loading/error states are visually consistent across all pages

### Validation Checks
1. **Behavioral check:** Starting the app with an empty database — all pages show empty states, not blank pages
2. **Behavioral check:** While data is loading, a loading indicator is visible
3. **Negative check:** No raw error messages, stack traces, or broken layouts are visible in any state
4. **Regression check:** All existing functionality still works (filters, pagination, charts, funnels, profiles)

### Requirement References
- NR-06, NFR-05, AC-15

---

## Task 23: Visual Polish and Design Consistency

**Depends on:** Task 10, Task 12, Task 19, Task 21 (all UI pages exist)
**Parallel with:** Task 22
**Estimated complexity:** Small

### Context
The hackathon allocates 15 points for UI and design quality. This task ensures visual coherence across the entire application: consistent colors, typography, spacing, and chart readability.

### What to Build
Perform a visual consistency pass across all pages:

**Color and typography:**
- A consistent color palette used across all pages (primary, secondary, accent, semantic colors for success/warning/error)
- Clear typography hierarchy (headings, body text, labels, captions)
- A defined chart color palette for series (10+ distinct, accessible colors)

**Component consistency:**
- All buttons share the same styling patterns (primary, secondary, ghost variants)
- All inputs, selects, and dropdowns have consistent borders, focus states, and padding
- Tables have consistent row styling, padding, and truncation behavior
- Event name badges/pills use consistent color coding
- Cards/panels use consistent backgrounds, borders, and spacing

**Chart readability:**
- Axis labels are formatted (abbreviated numbers like "1.2K", readable date formats)
- Chart grid lines are subtle but present
- Colors are distinguishable and accessible

**Spacing and layout:**
- Consistent gaps between sections
- Consistent padding within cards/panels
- Responsive behavior — no broken layouts on reasonable viewport sizes

### Acceptance Criteria
- [ ] Consistent color palette across all pages
- [ ] Clear typography hierarchy (headings, body, labels)
- [ ] Charts use a consistent, readable color palette
- [ ] Chart labels are formatted and readable
- [ ] All interactive elements have hover and focus states
- [ ] Spacing is consistent across pages
- [ ] The application looks professional and cohesive

### Validation Checks
1. **Behavioral check:** Opening each page shows a consistent visual style (same colors, fonts, spacing)
2. **Behavioral check:** Charts have readable axis labels and distinguishable series colors
3. **Behavioral check:** Buttons and inputs are styled consistently across all pages
4. **Regression check:** All existing functionality still works after styling changes

### Requirement References
- NFR-04, AC-15

---

## Task 24: Saved Queries

**Depends on:** Task 12, Task 19
**Parallel with:** Task 25, Task 26
**Estimated complexity:** Small

### Context
Nice-to-have feature (Tier 4). Analysts want to save their Insights queries and Funnel configurations with names so they can reload them later without rebuilding the analysis each time.

### What to Build
Add the ability to save and load analysis configurations:

**Storage:**
- A new persistent storage structure for saved queries: name, type ("trends" or "funnel"), configuration (the full set of parameters that define the query), creation timestamp

**Save capability:**
- On the Insights page: a "Save" button that prompts for a name and saves the current query configuration (event selection, measure, date range, granularity, breakdown, etc.)
- On the Funnels page: a "Save" button that saves the current funnel configuration (steps, date range)

**Load capability:**
- On both pages: a "Load Saved" dropdown listing saved queries of the matching type
- Selecting a saved query restores all its parameters and re-runs the analysis

**Delete capability:**
- Users can delete saved queries they no longer need

**Persistence:**
- Saved queries survive application restarts

### Acceptance Criteria
- [ ] Users can save an Insights query with a name
- [ ] Users can save a Funnel configuration with a name
- [ ] Saved queries appear in a dropdown list
- [ ] Selecting a saved query restores its configuration
- [ ] Users can delete saved queries
- [ ] Saved queries persist across restarts

### Validation Checks
1. **Behavioral check:** Saving an Insights query and then loading it restores all parameters
2. **Behavioral check:** Saving a Funnel configuration and loading it restores the steps and date range
3. **Behavioral check:** Deleting a saved query removes it from the list
4. **State check:** After restarting, previously saved queries are still available
5. **Regression check:** Pages work correctly without any saved queries

### Requirement References
- FR-43

---

## Task 25: Autocomplete for Event and Property Selectors

**Depends on:** Task 9, Task 13
**Parallel with:** Task 24, Task 26
**Estimated complexity:** Small

### Context
Nice-to-have feature (Tier 4). When there are many event types or properties, plain dropdowns become unwieldy. Autocomplete lets analysts type to filter options quickly.

### What to Build
Create a searchable dropdown component and apply it to selectors across the application:

**Searchable dropdown behavior:**
- A text input that filters the options list as the user types
- Dropdown showing matching options below the input
- Click to select an option
- Keyboard navigation: arrow keys to move through options, Enter to select, Escape to close

**Apply to:**
- Event name selectors on the Event Explorer, Insights, and Funnels pages
- Property selectors on the Insights page (breakdown and numeric aggregation property)

### Acceptance Criteria
- [ ] Typing in a selector filters the available options
- [ ] Clicking an option selects it
- [ ] Arrow keys navigate the dropdown list
- [ ] Enter selects the highlighted option
- [ ] Escape closes the dropdown
- [ ] Applied to event selectors on all pages
- [ ] Applied to property selectors on the Insights page

### Validation Checks
1. **Behavioral check:** Typing partial text in the event selector filters to matching event names
2. **Behavioral check:** Arrow down + Enter selects an option
3. **Behavioral check:** Escape closes the dropdown without selecting
4. **Regression check:** All selectors still work for click-based selection

### Requirement References
- FR-44

---

## Task 26: Multi-Event Comparison on Chart

**Depends on:** Task 12, Task 16 (multi-series chart support from breakdowns)
**Parallel with:** Task 24, Task 25
**Estimated complexity:** Small

### Context
Nice-to-have feature (Tier 4). Analysts want to overlay multiple event types on the same chart to compare volumes and trends directly — e.g., comparing "Signup Started" vs "Signup Completed" over time.

### What to Build
Extend the Insights page event selector to support multiple selections:

- Allow selecting 1–5 event types simultaneously
- When multiple events are selected (and no breakdown is active), fetch trends for each event and display as separate series on the same chart
- Each event gets a distinct color and appears in the legend
- Breakdowns should be disabled when multiple events are selected (to avoid confusion)
- Single event selection still works as before (no regression)

### Acceptance Criteria
- [ ] Users can select multiple event types (up to 5)
- [ ] Each selected event appears as a separate series on the chart
- [ ] Series are color-coded and labeled in the legend
- [ ] Works with all chart types (line, bar, area)
- [ ] Breakdown is disabled when multiple events are selected
- [ ] Single event selection works as before (no regression)

### Validation Checks
1. **Behavioral check:** Selecting 2 events renders 2 distinct series on the chart
2. **Behavioral check:** The legend shows both event names with their colors
3. **Behavioral check:** The breakdown selector is disabled/hidden when multiple events are selected
4. **Behavioral check:** Deselecting to one event re-enables breakdowns and works normally
5. **Regression check:** Single event selection still works identically to before

### Requirement References
- FR-45

---

## Cross-Cutting Concerns

**Provide this section to the Planner agent so it can incorporate these constraints into every Developer agent's task context.**

- **No external dependencies:** The entire application must run locally on a single machine. No cloud services, no external APIs, no CDNs, no external database servers. Everything is self-contained.
- **No authentication:** The application does not require user login or any form of authentication.
- **Single start command:** The application must start with a single documented command. No multi-step setup.
- **Data persistence:** All data must survive application restarts. Use local/embedded storage.
- **Identity resolution on all reads:** Every query, aggregation, or user lookup must resolve through the identity mapping. "Unique users" always means resolved identities, not raw device/user IDs.
- **Strict typing:** No loose or untyped data structures. All data contracts must be respected throughout.
- **Incremental buildability:** After every task, the application must start without errors. No task may leave the system in a broken state.
- **Code quality:** Code should pass linting, have coherent architecture with clear separation of concerns, contain no dead code, and include a README with documentation.

## Open Questions

| # | Question | Impact | Default Assumption |
|---|---|---|---|
| Q1 | What happens when a device already mapped to user A sends an event with user B's identity? | Affects identity resolution conflict handling | Reject the conflicting mapping silently. Still persist the event. The original mapping remains intact. |
| Q2 | Should funnels support a configurable conversion window or is timestamp ordering within the date range sufficient? | Affects funnel computation complexity | Timestamp ordering within the selected date range is sufficient. |
| Q3 | Should the Event Explorer support full-text search across properties, or only filter by event name? | Affects Event Explorer scope | Only event name filtering is required per the spec. |
| Q4 | When sample data is regenerated, should it append or replace? | Affects seed behavior | Replace (clear and regenerate). |
| Q5 | Should the identity resolution test use the API layer or test the logic directly? | Affects test architecture | Either approach satisfies NFR-03. The Planner agent should decide based on the chosen tech stack. |
