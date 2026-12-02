# Feature Specification: Nextep — Anime Airing Tracker & Catch-up Planner

**Feature Branch**: `main` (no feature branch; spec directory `001-nextep-airing-tracker`)

**Created**: 2026-12-02

**Status**: Draft

## Clarifications

### Session 2026-12-02

- Q: When must release-reminder browser notifications be delivered? → A: Only while the app (tab or
  installed window) is open/running; no server-side push. Releases missed while closed appear in
  Upcoming releases on next open.
- Q: Where does a guest view their temporary list? → A: In a guest mode of My list: the page is open
  to guests and shows the device list with a "sign in to keep it" banner; only the account-backed list
  requires sign-in. Planner, Dashboard and Profile stay fully protected.
- Q: How are episodes of different shows allocated in the catch-up plan? → A: By a user-arranged
  priority order; the default order is fewest episodes behind first, and the user can reorder it.

**Input**: User description: "Nextep — an anime seasonal tracker and airing calendar, in the spirit of
LiveChart.me and MyAnimeList. The core is not a 'watched diary' but keeping up with currently airing
anime: what airs this week, when the next episode comes out in the user's own timezone, how far behind
the user is, and a plan to catch up." (Full brief — users and access, catalog, watchlist CRUD, catch-up
planner, reminders, dashboard, profile, pages, PWA/offline, out of scope — is captured in the
requirements below.)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Discover anime in the catalog and open its details (Priority: P1)

A visitor (signed in or not) opens the catalog, types part of a title, narrows results with filters
(format, airing status, genres, season + year, minimum score, country of origin), changes the sort
order and page size, pages through results, and opens a title to see its full details, including when
the next episode airs in their own timezone with a live countdown. They can copy the URL and share or
reload it and land on exactly the same results.

**Why this priority**: The catalog is the entry point to everything else (adding to the list,
planning, reminders) and is usable without an account; it alone is a demonstrable product.

**Independent Test**: As a guest, search "frieren", apply three filters, sort by score, set page size
to 24, go to page 2, reload the page, press Back and Forward, then open a title — results and
settings are preserved at every step and the details page shows all required fields.

**Acceptance Scenarios**:

1. **Given** the catalog is open, **When** the user types a search term, **Then** results update
   only after the user pauses typing, and intermediate keystrokes do not each trigger a lookup.
2. **Given** search, filters, sort, page and page size are set, **When** the page is reloaded or
   the URL is opened in a new tab, **Then** the same settings and results are shown.
3. **Given** the user changed filters several times, **When** they press browser Back, **Then** the
   previous settings and their results are restored.
4. **Given** the user re-applies settings identical to the current ones, **When** nothing changed,
   **Then** no new catalog lookup is made.
5. **Given** the user changes settings rapidly, **When** an older lookup finishes after a newer one,
   **Then** only the newest results are shown.
6. **Given** a filter combination with no matches, **When** results load, **Then** an empty state
   explains that nothing matched and offers to reset filters.
7. **Given** a details URL with a non-existent or malformed ID, **When** opened, **Then** a
   "title not found" state is shown with a link back to the catalog.
8. **Given** an airing title, **When** its details page is open, **Then** the next episode number
   and a countdown that ticks every second are shown in the user's local time.

---

### User Story 2 - Sign up and manage a personal watchlist (Priority: P1)

A visitor adds a few titles to a temporary list on their device, then signs up with email and
password. On first sign-in they are offered to merge the device list into their account. They then
manage their list: add titles with a status, filter the list by status, update status, episodes
watched, score and notes, and delete entries after confirmation. Their data is still there after
logging out and back in, on any device.

**Why this priority**: Accounts and the personal list are the secondary entity with full CRUD and
the basis for the planner, dashboard and profile.

**Independent Test**: As a guest add 3 titles; sign up; accept the merge; edit one entry's progress
and score; delete another; reload; log out; log in — the list reflects every change, and a second
account sees none of it.

**Acceptance Scenarios**:

1. **Given** the signup form, **When** the user enters an invalid email, mismatched confirmation,
   or a password shorter than 8 characters or lacking a digit or a special character, **Then** the
   specific error is shown next to the field and announced to assistive technology, and the form is
   not submitted.
2. **Given** valid credentials, **When** the user signs up or logs in, **Then** a loading state is
   shown during the attempt, and on success the header shows the signed-in user.
3. **Given** wrong credentials or an already-registered email, **When** submitted, **Then** a
   clear, non-technical error is shown.
4. **Given** a signed-in user closes and reopens the app, **When** it loads, **Then** they are still
   signed in.
5. **Given** a guest opens Planner, Dashboard or Profile, **When** the page loads, **Then** they
   are redirected to Login and, after logging in, returned to the page they wanted; **Given** a guest
   opens My list, **Then** they see their device list with a banner inviting them to sign in to keep it.
6. **Given** a guest device list with titles, **When** the user signs in, **Then** they are offered
   to merge it; on acceptance the titles are added to the account without creating duplicates.
7. **Given** a list entry, **When** the user sets episodes watched above the episodes aired so far
   (or above the total for a finished show), or a score outside 1–10, **Then** the change is
   rejected with an explanatory message.
8. **Given** a "planning" entry, **When** the user logs an episode, **Then** its status becomes
   "watching" automatically.
9. **Given** a "watching" entry of a finished show, **When** the user logs its last episode,
   **Then** its status becomes "completed" automatically.
10. **Given** the user chooses Delete on an entry, **When** they confirm, **Then** the entry is
    removed and a success message is shown; **When** they cancel, nothing changes.
11. **Given** any create, update or delete, **When** it is in progress, succeeds or fails, **Then**
    the user sees pending, success or error feedback respectively, and a failed change does not
    remain shown as saved.

---

### User Story 3 - Build and follow a catch-up plan (Priority: P2)

A signed-in user who is behind on several airing shows opens the Catch-up planner, sees how many aired
episodes they have not watched per show and in total, sets a daily time budget and the weekdays they
watch, and gets a day-by-day plan saying which episodes to watch on which date and the date they will
be fully caught up — or a clear message that they never will at this pace. They save the plan and tick
episodes off; progress and the plan update immediately.

**Why this priority**: This is the business operation linking anime and watchlist entries and the
product's core differentiator.

**Independent Test**: With 3 "watching" entries that are behind, set 60 minutes/day on Mon, Wed,
Sat; verify the plan respects the budget and weekdays, includes episodes that will air during the
plan, and shows a caught-up date; mark one planned episode watched and see progress and plan change.

**Acceptance Scenarios**:

1. **Given** "watching" entries, **When** the planner opens, **Then** each shows episodes aired,
   episodes watched and episodes behind, plus the total time needed to catch up.
2. **Given** a daily budget and chosen weekdays, **When** the plan is generated, **Then** no
   planned day exceeds the budget (except as described in Edge Cases), no episodes are planned on
   unselected weekdays, and episodes of each show appear in episode order.
3. **Given** shows that will release new episodes during the plan, **When** the plan is generated,
   **Then** those episodes are scheduled no earlier than their release date and are counted in the
   caught-up date.
4. **Given** a budget too small to keep up with new releases, **When** the plan is generated,
   **Then** the app states that the user will not catch up at this pace and shows the minimum
   weekly time needed to do so.
5. **Given** a generated plan, **When** the user saves it, **Then** it is still there after reload
   and on another device.
6. **Given** a saved plan, **When** the user marks a planned episode watched (or logs progress from
   the list or details page), **Then** the entry's progress increases, the plan is recalculated and
   both changes are visible without reloading.
7. **Given** no entries are behind, **When** the planner opens, **Then** it states the user is
   caught up and suggests titles airing this week.

---

### User Story 4 - See what airs this week and this season (Priority: P2)

Anyone opens Home to see what airs today and this week and what is trending this season, the Weekly
schedule to see a Monday–Sunday calendar of episodes airing this week in their own timezone, and the
Seasonal chart to browse the current, previous and next season.

**Why this priority**: Answers the core "when is the next episode" question and makes the app useful
before any list exists.

**Independent Test**: Open the Weekly schedule with the device timezone set to two different zones;
the same episode moves to the correct local day and time. Switch the Seasonal chart between previous,
current and next season.

**Acceptance Scenarios**:

1. **Given** the Weekly schedule, **When** it loads, **Then** episodes are grouped Monday through
   Sunday of the current week by local air date and show local air time, title and episode number.
2. **Given** the user has titles in their list, **When** viewing the schedule, **Then** those
   titles are visually marked and can be shown exclusively with a "My titles only" toggle.
3. **Given** the Seasonal chart, **When** the user switches season, **Then** the chosen season is
   reflected in the URL and survives reload.
4. **Given** Home, **When** it loads, **Then** it shows episodes airing today, a this-week preview
   and trending titles of the current season, each linking to details.

---

### User Story 5 - Dashboard and profile (Priority: P3)

A signed-in user opens the Dashboard to see statistics computed from their own list (titles in list,
episodes watched, hours watched, mean score, completion rate, episodes behind) and breakdowns by
status, genre and format, and clicks any of them to jump to the matching records. On Profile they see
their email, display name and member-since date, can change their display name, and see recent
activity.

**Why this priority**: Required by grading and valuable, but depends on stories 2–3 for data.

**Independent Test**: With a known list, verify each statistic by hand, click the "dropped" segment
of the status breakdown and land on My list filtered to dropped; rename the display name and see it
in the header.

**Acceptance Scenarios**:

1. **Given** a list with entries, **When** the Dashboard opens, **Then** at least 6 statistics and
   at least 3 breakdowns (status, genre, format) are shown, all matching the list's actual data.
2. **Given** a statistic or breakdown segment, **When** clicked, **Then** the user is taken to the
   records it summarises (e.g. My list filtered by that status, genre or format, or the Planner for
   "episodes behind").
3. **Given** an empty list, **When** the Dashboard opens, **Then** an empty state invites the user
   to browse the catalog instead of showing zeros as charts.
4. **Given** Profile, **When** the user saves a new display name (1–40 characters), **Then** it is
   persisted and shown in the header immediately.
5. **Given** the user logged episodes, changed statuses or saved plans, **When** Profile opens,
   **Then** the most recent of these actions are listed newest first with timestamps.

---

### User Story 6 - Install the app and use it offline (Priority: P3)

A user installs Nextep to their home screen or desktop. Later, without a connection, they open it,
see the offline indicator, browse catalog pages and details they opened before (with covers), and
view their list. Anything not available offline leads to a dedicated offline page. When the
connection returns, the indicator updates and data refreshes.

**Why this priority**: Mandatory by grading; builds on all other stories.

**Independent Test**: On the deployed app, install it, visit catalog page 1 and two details pages,
go offline, reload, revisit those pages, open an unvisited title (offline page appears), go online
(indicator changes, data refreshes).

**Acceptance Scenarios**:

1. **Given** a supported browser, **When** the user visits the deployed app, **Then** it can be
   installed and launches in its own window with its name and icon.
2. **Given** the device goes offline, **When** using the app, **Then** a visible indicator shows
   offline status within 2 seconds, and returns to online within 2 seconds of reconnection.
3. **Given** offline, **When** the user opens a previously visited catalog page, details page or
   their list, **Then** the last-seen content and covers are shown, labelled as possibly outdated.
4. **Given** offline, **When** the user opens content never loaded before, **Then** the dedicated
   offline page explains the situation and offers a way back to available content.
5. **Given** the connection returns, **When** the indicator switches to online, **Then** the current
   view refreshes its data without a manual reload.
6. **Given** a new version is deployed, **When** the user next opens the app, **Then** they are
   offered to update and stale cached content is replaced.

---

### User Story 7 - Episode release reminders (Priority: P3)

A signed-in user enables reminders on some list entries, sees an "Upcoming releases" list of their
next episodes, and receives a browser notification when an episode of a reminded title is released.

**Why this priority**: Rounds out the "keep up" promise; least critical for grading.

**Independent Test**: Enable a reminder on a title airing within the next hours, grant notification
permission, and observe the notification at release; deny permission and see the in-app fallback.

**Acceptance Scenarios**:

1. **Given** a list entry of an airing title, **When** the user toggles its reminder, **Then** the
   setting persists across reloads and devices.
2. **Given** reminders are enabled, **When** viewing Upcoming releases, **Then** reminded titles are
   listed by next local air time with countdowns.
3. **Given** notification permission is granted, **When** a reminded episode is released, **Then**
   a browser notification is shown while the app (tab or installed window) is open; releases that
   happened while the app was closed are listed as "released" in Upcoming releases on next open.
4. **Given** permission is denied or unsupported, **When** a reminded episode is released, **Then**
   an in-app notice is shown instead, and the reminder UI explains how to enable notifications.

---

### Edge Cases

- A show's total episode count is unknown (ongoing): progress is capped at episodes aired so far,
  and "completed" is never set automatically.
- A show's airing data changes (delay, hiatus, extra episode): the planner and countdowns use the
  latest data on next load; a saved plan is recalculated rather than kept stale.
- A single episode is longer than the daily budget (e.g. a 90-minute special): it is scheduled
  alone on one watch day and flagged as over budget rather than never scheduled.
- No weekdays selected or budget of 0: plan generation is blocked with a validation message.
- The plan horizon would exceed one year: the app reports that the user will not catch up at this
  pace instead of producing an endless plan.
- Episode duration unknown: a default of 24 minutes is assumed and marked as estimated.
- Daylight-saving transitions and timezones with non-hour offsets: local days and times stay correct.
- The guest list contains a title already in the account: merge keeps the account entry and skips
  the guest one; no duplicates are created.
- The same title is added twice (double click, two tabs): only one entry exists.
- A signed-in user's session expires or is revoked: they are sent to Login with an explanation and
  their unsaved form input is not silently lost.
- Another user's data is requested directly (e.g. by guessing an identifier): access is refused by
  the data store, not only hidden by the interface.
- The catalog service is rate-limited or unavailable: a retryable error state is shown; cached
  results are shown when available.
- A page number beyond the last page or an invalid query parameter in the URL: the app falls back to
  the nearest valid value and corrects the URL.
- Edits made while offline [assumed]: kept on the device, shown as "pending sync" and synchronised
  automatically on reconnect.

## Requirements *(mandatory)*

### Functional Requirements

**Access and accounts**

- **FR-001**: Guests MUST be able to use Home, About, Catalog, Anime details, Seasonal chart, Weekly
  schedule, My list (guest mode), Login, Signup, Offline and Not Found pages without an account.
- **FR-002**: Users MUST be able to sign up with email and password; the system MUST validate email
  format, require a matching password confirmation, and require a password of at least 8 characters
  containing at least one digit and one special character.
- **FR-003**: Users MUST be able to log in and log out; the session MUST persist across reloads and
  app restarts until logout.
- **FR-004**: The interface MUST react to sign-in state changes immediately across all pages, show
  loading and error states for every authentication action, and display the signed-in user's display
  name (or email) in the header.
- **FR-005**: Catch-up planner, Dashboard and Profile MUST require sign-in; guests opening them MUST
  be redirected to Login and returned to the requested page after signing in. The account-backed My
  list is available only when signed in (see FR-008 for guest mode).
- **FR-006**: Every personal record MUST be readable and writable only by its owner, enforced by the
  data store itself; no interface path or direct request may expose another user's data.

**Guest list**

- **FR-007**: Guests MUST be able to add titles with a status to, update and remove them from a
  temporary list stored only on their device, and see each title's list status on cards and details.
- **FR-008**: Guests opening My list MUST see their temporary device list (view, filter by status,
  update status and progress, remove) with a persistent banner explaining that it is stored only on
  this device and inviting them to sign in to keep it.
- **FR-009**: On sign-in with a non-empty guest list, the system MUST offer to merge it into the
  account; accepted merges MUST add missing titles without duplicates, and the guest list MUST then
  be cleared. Declining keeps the guest list on the device.

**Catalog (primary entity: Anime)**

- **FR-010**: The catalog MUST offer access to at least 100 (in practice thousands of) titles,
  searched, filtered, sorted and paginated by the external catalog service, never by filtering or
  sorting an already loaded page.
- **FR-011**: The catalog MUST provide a text search that waits until the user pauses typing
  (approximately 400 ms) before searching.
- **FR-012**: The catalog MUST provide at least these filters: format, airing status, genres
  (multiple), season + year, minimum average score, country of origin.
- **FR-013**: The catalog MUST support sorting by popularity, average score, start date, title and
  trending, each ascending or descending where meaningful.
- **FR-014**: The catalog MUST paginate with a selectable page size (12, 24, 48) and show the
  current page and whether further pages exist.
- **FR-015**: Search term, every filter, sort, page and page size MUST be reflected in the page URL,
  restored on reload and on browser Back/Forward, and shareable.
- **FR-016**: Identical consecutive search settings MUST NOT trigger a new lookup; when lookups
  overlap, only the result of the most recent settings MUST be displayed and superseded lookups
  MUST be abandoned.
- **FR-017**: Catalog and every data view MUST show distinct loading, error (with retry), empty and
  not-found states.
- **FR-018**: The details page MUST be loaded separately by title ID and show at least: native,
  romaji and English titles; cover and banner; synopsis; format; episode count and episode duration;
  airing status; season and year; studios; genres; average score; next episode number with a live
  countdown in local time when airing; and actions to add to the list or change its list status.
- **FR-019**: Unknown or malformed title IDs MUST show a "title not found" state, distinct from the
  global 404 page for unknown routes.

**Seasonal chart, weekly schedule, home**

- **FR-020**: The Seasonal chart MUST show titles of the current, previous and next season, with the
  selected season in the URL.
- **FR-021**: The Weekly schedule MUST show episodes airing Monday–Sunday of the current week,
  grouped by the user's local day, with local air time and episode number, and allow moving to the
  previous/next week and filtering to titles in the user's list.
- **FR-022**: Home MUST show episodes airing today, a this-week preview, and trending titles of the
  current season.

**Watchlist entries (secondary entity, full CRUD)**

- **FR-023**: Signed-in users MUST be able to create an entry for a title with a status (planning,
  watching, completed, paused, dropped); at most one entry per title per user.
- **FR-024**: Users MUST be able to view their entries with filters by status, genre and format and
  sorting by title, last updated and episodes behind; filters MUST be reflected in the URL.
- **FR-025**: Users MUST be able to update status, episodes watched, score (1–10, optional) and
  notes (up to 1000 characters) of an entry.
- **FR-026**: Episodes watched MUST NOT be negative nor exceed episodes aired so far (or the total
  for finished shows); score MUST be an integer 1–10 or empty; violations MUST be shown per field.
- **FR-027**: Logging an episode on a "planning" entry MUST set it to "watching"; reaching the final
  episode of a finished show MUST set it to "completed"; setting "completed" on a finished show MUST
  set episodes watched to the total.
- **FR-028**: Users MUST be able to delete an entry only after explicit confirmation.
- **FR-029**: Every create, update and delete MUST show pending, success and error feedback; changes
  MUST persist across reloads, logout/login and devices.
- **FR-030**: Users MUST be able to log "+1 episode" from My list, the details page and the plan.

**Catch-up planner (business operation)**

- **FR-031**: For each "watching" entry the system MUST compute episodes aired, episodes behind
  (aired − watched) and time to catch up (behind × episode duration) from the title's current airing
  data.
- **FR-032**: Users MUST be able to set a daily time budget (15–600 minutes) and the weekdays they
  watch (at least one); these settings MUST be saved.
- **FR-033**: The system MUST generate a day-by-day plan starting today that assigns whole episodes
  to selected weekdays within the budget, keeps each show's episodes in order, never schedules an
  episode before it airs, and includes episodes that will air during the plan.
- **FR-034**: Episode allocation across shows MUST follow a user-arranged priority order: each watch
  day is filled from the highest-priority show that has an available unwatched episode. The default
  order is fewest episodes behind first (ties by earliest next release); users MUST be able to reorder
  shows, and the order MUST be saved with the planner settings.
- **FR-035**: The plan MUST state the date the user will be fully caught up, or, when weekly capacity
  is below the weekly runtime of new releases or the plan would exceed 365 days, state that the user
  will not catch up at this pace and show the minimum weekly time needed.
- **FR-036**: Users MUST be able to save the plan; saving a plan MUST be recorded as activity.
- **FR-037**: Any change to progress of a planned entry (from the plan, My list or details) MUST
  update the entry and recalculate the saved plan, visibly and without reload.

**Reminders**

- **FR-038**: Users MUST be able to enable or disable release reminders per list entry; the setting
  MUST persist.
- **FR-039**: The system MUST show an Upcoming releases list of reminded titles ordered by next local
  air time.
- **FR-040**: The system MUST request notification permission only after a user action, show browser
  notifications for reminded episodes released while the app is open where permitted, and fall back
  to in-app notices otherwise. No server-side push delivery is provided.

**Dashboard and profile**

- **FR-041**: The Dashboard MUST compute from the user's real list: titles in list, episodes watched,
  hours watched (watched × duration), mean score (scored entries only), completion rate (completed ÷
  entries not in planning), and total episodes behind.
- **FR-042**: The Dashboard MUST show breakdowns by status, by genre and by format.
- **FR-043**: Each statistic and breakdown segment MUST navigate to the matching records (My list
  with the corresponding filter, or the Planner).
- **FR-044**: Profile MUST show email, display name and member-since date, allow editing the display
  name (1–40 characters) with validation and feedback, and list the 20 most recent activities
  (episodes logged, status changes, plans saved) newest first.

**Navigation, pages and quality**

- **FR-045**: The app MUST provide these pages: Home, About, Login, Signup, Catalog, Anime details,
  Seasonal chart, Weekly schedule, My list, Catch-up planner, Dashboard, Profile, Offline and Not
  Found; signed-in-only pages share a common layout with the public ones (header, navigation,
  offline indicator).
- **FR-046**: Unknown routes MUST show a custom Not Found page with navigation back.
- **FR-047**: All forms MUST have visible labels, per-field error messages announced to assistive
  technology, and be fully keyboard-operable.
- **FR-048**: Layouts MUST work from 360 px wide to desktop without horizontal scrolling.
- **FR-049**: The app MUST offer a light and a dark theme following the device preference, with a
  manual toggle remembered per device.
- **FR-050**: About MUST describe the project, its data source and its features.

**Installability and offline**

- **FR-051**: The app MUST be installable with a name, short name, icons and standalone display.
- **FR-052**: The app shell and static assets MUST be available offline after the first visit.
- **FR-053**: Previously loaded catalog pages, details, cover images and the user's list MUST be
  viewable offline; content shown from the offline store MUST be labelled as possibly outdated.
- **FR-054**: When required content is unavailable offline, a dedicated Offline page MUST be shown.
- **FR-055**: An online/offline indicator MUST be visible on every page; on reconnection, visible
  data MUST refresh automatically.
- **FR-056**: When a new app version is available, the user MUST be offered to update, and outdated
  cached content MUST be replaced.

### Key Entities *(include if feature involves data)*

- **Anime (title)**: A show from the external catalog. Attributes: identifier; native, romaji and
  English titles; cover and banner images; synopsis; format; total episodes (may be unknown);
  episode duration; airing status; season and year; start date; studios; genres; average score;
  popularity; country of origin; next airing episode (number and release time). Read-only.
- **Airing episode**: A scheduled release of one episode of an anime: anime reference, episode
  number, release time. Drives the weekly schedule, countdowns, reminders and planner.
- **User**: An account: identifier, email, display name, member-since date.
- **Watchlist entry**: A user's relation to one anime: owner, anime reference with a snapshot of the
  fields needed offline and for statistics (title, cover, format, genres, total episodes, duration),
  status, episodes watched, score, notes, reminder flag, created and updated times. One per user per
  anime.
- **Guest list item**: Same shape as a watchlist entry, without owner, stored only on the device.
- **Catch-up settings**: Per user: daily time budget, selected weekdays and show priority order.
- **Catch-up plan**: Per user: generation time, ordered days each listing (anime, episode number,
  minutes), projected caught-up date or "not at this pace" with minimum weekly time needed.
- **Activity**: Per user: type (episode logged, status changed, plan saved), anime reference where
  relevant, details, timestamp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After the user stops typing, catalog results appear within 1.5 seconds on a typical
  4G connection in 95% of searches.
- **SC-002**: Reloading or sharing any catalog, seasonal chart or My list URL restores 100% of the
  search, filter, sort and paging settings.
- **SC-003**: Typing a 10-character search term at normal speed triggers exactly one catalog lookup;
  re-applying unchanged settings triggers none.
- **SC-004**: In a rapid-change test (5 setting changes within 2 seconds), the displayed results
  always correspond to the final settings.
- **SC-005**: A new visitor can sign up and add their first title to their list in under 2 minutes.
- **SC-006**: List changes survive reload and logout/login in 100% of cases; a second account sees 0
  records of the first in both the interface and direct data access attempts.
- **SC-007**: A catch-up plan for up to 30 "watching" entries is shown within 1 second of submitting
  settings, and marking an episode watched updates progress and plan within 1 second.
- **SC-008**: For a hand-calculated reference scenario, the planner's caught-up date matches exactly,
  and every planned day stays within budget (except flagged single over-long episodes).
- **SC-009**: Every Dashboard statistic matches a manual calculation from the same list.
- **SC-010**: Every page is usable at 360 px width without horizontal scrolling, and all forms can be
  completed with keyboard alone.
- **SC-011**: On the deployed app, installation succeeds in a Chromium-based browser, and with the
  network disabled 100% of previously visited catalog pages, details pages and the user's list open
  with their images.
- **SC-012**: Every grading checklist item (Constitution Appendix A) is demonstrable on the deployed
  app during a 10-minute walkthrough.

## Assumptions

- The external anime catalog service (AniList) is the sole source of anime, season and airing data;
  it has thousands of titles and supports server-side search, filtering, sorting and paging. Its rate
  limits apply; the app degrades to cached content and retryable errors when limited.
- The account and personal data service (Firebase Authentication + Firestore) is the only backend;
  no custom server is deployed.
- "Episodes aired" for an airing show is the next airing episode number minus one; for a finished
  show it is the total episode count.
- Episode duration defaults to 24 minutes when unknown and is shown as estimated.
- Weeks start on Monday; all dates and times are shown in the device's timezone.
- Reminders work only while the app is running (no server-side push), keeping the project on the
  free tier of the backend service with no deployed server code.
- One active catch-up plan per user; generating a new one replaces the previous one.
- Edits made while offline are kept on the device, shown as pending and synchronised on reconnect;
  adding a new title offline is possible only if its data was previously loaded.
- Watchlist entries store a snapshot of key title fields so the list, dashboard and offline view work
  without re-querying the catalog; snapshots refresh whenever the title is loaded online.
- Merge conflicts on login keep the account's entry for titles present in both lists.
- Only email + password authentication; password reset and email verification are not required
  beyond what the authentication provider offers by default.
- Interface language is English.
- Out of scope: social features, comments, MyAnimeList/AniList account sync, streaming video,
  payments.

## Requirements Coverage (Constitution Appendix A)

| Appendix A area | Covered by |
|-----------------|------------|
| Deployment | SC-011, SC-012, FR-051–FR-056 |
| Architecture & routing (nested, layouts, dynamic, 404, protected) | FR-005, FR-018, FR-045, FR-046 |
| Required pages | FR-045 (Items List = Catalog, Item Details = Anime details, Secondary Entity Management = My list, Profile/Favorites = Profile) |
| Primary entity (≥100 records, search, ≥5 filters, sort, paging, details ≥7 fields, invalid IDs) | FR-010–FR-019 |
| Secondary entity full CRUD with validation and feedback | FR-023–FR-030 |
| Business operation linking entities | FR-031–FR-037 (Catch-up planner) |
| Search: debounce, URL sync, no duplicates, out-of-order | FR-011, FR-015, FR-016, SC-002–SC-004 |
| Authentication | FR-002–FR-006 |
| Personalisation & profile, guest local data, merge | FR-006–FR-009, FR-038, FR-044 |
| State & hooks (debounce, fetching, business logic) | Realised in plan; driven by FR-011, FR-016, FR-031–FR-037 |
| PWA & offline | FR-051–FR-056 |
| UI/UX & dashboard (≥4 stats, ≥2 breakdowns, interactive) | FR-041–FR-043, FR-047–FR-049 |
| Submission & defense | Constitution workflow gates; SC-012 |
