---
name: project-structure
description: Map of this project - what the app is, its page layout (panels and sections), shared components, data flow, folders and commands. Use at the start of any task in this repo, before searching for, adding, moving or renaming code.
---

# Project structure

Fantasy Cope Machine: a static React + TypeScript + Vite web app that analyses Sleeper fantasy football leagues (real vs all-play records, schedule swaps, lineups, playoff odds). There is no backend. It reads public APIs and JSON files published to the `data` branch by a GitHub Action.

For how to write code here, follow the `react-clean-code` skill. For what each stat means and what each `domain/` file does, see `README.md`.

## Page layout

`App` shows `HomePage` (no user searched) or `MainPage`. The main page has four panels:

| Panel | Component | Sections |
|---|---|---|
| Filters | `league/FiltersPanel` | League, Team, Weeks |
| Season | `season/SeasonPanel` | Season record, Weekly matchups |
| Leaderboard | `leaderboard/LeaderboardPanel` | All-play leaderboard, All-play chart |
| Playoffs | `playoffs/PlayoffPanel` | Playoffs, Playoff odds |

- `Panel` is an untitled card with a `label` for screen readers. `Section` has the visible title, with optional `titleHint` and `actions`. A panel contains sections; don't give a panel its own title.
- Sections can be hidden: Team and Weeks when they have no fields, Weekly matchups and All-play chart without a selected team, Playoff odds once the season is over. The Leaderboard panel is hidden until a week has been played, and the Playoffs panel when there is no bracket.
- The Playoffs section is titled "Playoffs simulation" before the playoffs start.
- From 1520px wide, `SidebarLayout` puts the filters in a sticky sidebar. Below that, panels are stacked. The phone breakpoint is 640px.

The Team and Weeks filters depend on the loaded season, so they are rendered from `season/` into the filters panel with `FilterPortal` and `FilterSlot`.

## Shared components (`src/components/common/`)

Check here before writing new UI:

- **Containers:** `Panel`, `Section`, `Modal` (with `ModalHeader`, `ModalBody`, `ModalFooter`)
- **Controls:** `Listbox`, `ListboxField`, `SegmentedControl`, `Toggle`, `StepNavigator`, `WeekNavigator`, `CloseButton`
- **Feedback:** `StatusMessage` (loading, error and info messages), `Spinner`
- **Teams:** `TeamIdentity`, `TeamLinks`, `UserAvatar`

`LineupDialog` (a matchup) and `LeagueSettingsDialog` both use `Modal`. `Modal` owns size, scrolling and closing, so don't redo those in a dialog's own CSS.

## Data flow

```
api/<source>  ->  services/  ->  hooks/  ->  context/  ->  components/
                                   |
                                domain/ (pure calculations)
```

1. `UserSearchProvider` finds the user and their leagues.
2. `LeagueBrowser` loads the chosen `Season` with `loadSeason`, and provides the league settings and filter slots.
3. `SeasonView` applies custom league settings (`useAdjustedSeason`).
4. `SeasonContent` adds projections and live matchups (`useRegularSeason`), picks the weeks that count (`useCountedSeason`), then renders the Season, Leaderboard and Playoffs panels inside `SeasonSelectionProvider`.

The current view (user, league, season, team, schedule, week, live week, phase) is kept in the URL, through `utils/urlParams.ts`.

## Folders

```
src/
  pages/         HomePage, MainPage
  components/    common, icons, layout, plus one folder per feature:
                 home, search, league, season, record, matchups, lineup, leaderboard, playoffs, settings
  context/       xxxContext.ts (context and hook) with XxxProvider.tsx
  hooks/         Stateful logic
  domain/        Pure fantasy logic: no React, no network
  services/      Loading and caching
  api/           sleeper, espn, playerIds, publishedData
  types/         models.ts, the shared models
  constants/     Static data
  utils/         Generic helpers
  styles/        variables.css (design tokens, light and dark), base, shared classes, data tables
scripts/         Node scripts the GitHub Action runs to publish players and injuries
```

`dist/` and `data-out/` are generated and ignored by git.

## Commands

- `npm run dev`: dev server on port 5173 (`dev` in `.claude/launch.json`)
- `npx tsc -b`, `npx eslint src`, `npm run build`: the checks to run after a change. There is no test suite.

## Keeping this up to date

When a change adds, renames, moves or removes a panel, section, shared component, folder or data flow step, update this file in the same change, along with "Project structure" in `README.md`.
