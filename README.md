# CityLayer

CityLayer is a local-first React + Vite demo app for discovering city events, joining local groups, saving plans, building a simple calendar, and planning a city day on one clean planner map.

## Project Folder

Work inside this folder:

```cmd
C:\Users\jamil\OneDrive\Apps\city-layer\city-layer
```

Do not edit the parent folder:

```cmd
C:\Users\jamil\OneDrive\Apps\city-layer
```

## Run Locally

```cmd
cd /d C:\Users\jamil\OneDrive\Apps\city-layer\city-layer
npm install
npm run dev
```

Open:

```cmd
http://localhost:5173
```

## Build

```cmd
npm run build
```

## What The App Includes

- Local demo login, signup, and onboarding.
- Home page with recommended event cards.
- Explore Events with search, filters, save, going, details, and alerts.
- Groups with join/leave and group details.
- Saved page for saved events, going events, and joined groups.
- Calendar with activity dots, selected-day details, local plans, and Going status.
- Planner for day/weekend plans.
- Alerts page for local alert rules.
- Submit Event and Create Group forms.
- Profile and Settings/About pages.
- Map page with one real Planner Map.

## Main Routes

- `/login`
- `/signup`
- `/welcome`
- `/`
- `/explore`
- `/events/:id`
- `/groups`
- `/groups/:id`
- `/map`
- `/saved`
- `/calendar`
- `/planner`
- `/alerts`
- `/submit-event`
- `/create-group`
- `/profile`
- `/settings`

## Local Demo Auth

CityLayer currently uses local demo authentication in `localStorage`.

- Login/signup are local only.
- Email or phone login is supported for the demo.
- There is no real account server yet.
- There is no real SMS verification yet.
- There is no real email verification yet.

## Local Data

CityLayer stores demo data locally in the browser with `localStorage`.

Common keys include:

- `citylayer_user`
- `citylayer_users`
- `citylayer_auth`
- `citylayer_onboarding_complete`
- `citylayer_saved_events`
- `citylayer_going_events`
- `citylayer_joined_groups`
- `citylayer_submitted_events`
- `citylayer_created_groups`
- `citylayer_alerts`
- `citylayer_calendar_plans`
- `citylayer_planner_items`
- `citylayer_notification_settings`
- `citylayer_display_mode`

Seed event and group data lives in `src/citySeed.js`.

Local app actions live in `src/cityTools.js`.

Shared storage helpers live in `src/lib/storage.js`.

Calendar helpers live in `src/lib/calendar.js`.

## Calendar Dot Rules

Calendar dots show activity categories or strong planning status.

Current dots include:

- Music
- Food
- Outdoors
- Going
- Group
- Created
- Arts
- Tech
- Family
- Learning
- Wellness
- Community

Calendar dots do not include:

- Saved
- Upcoming
- Alert

Saved events can still show a Saved status inside the selected-day activity card, but saving an event does not create a calendar dot.

Going uses the cyan dot color `#18FFFF` and only appears after a user marks an event as Going.

## Submit Event

The Submit Event form asks for:

- Event title
- Category
- Location
- Venue
- Date
- Time
- Description
- Organizer name
- Contact email
- Contact phone
- Ticket, RSVP, or info link
- Questions note
- Allow questions toggle

Submitted events are saved locally to `citylayer_submitted_events`.

Submitted event details can show organizer contact info and question notes.

## Create Group

The Create Group form asks for:

- Group name
- Category
- Location
- Schedule/frequency
- Description
- Organizer name
- Contact email
- Contact phone
- Website, chat, or social link
- Question prompt
- Allow member questions toggle

Created groups are saved locally to `citylayer_created_groups`.

Group details can show organizer contact info and question prompts.

## Map

The Map page has one real Leaflet map: the Planner Map.

The other map ideas are represented as quick action cards, not extra full maps.

## Current Limits

CityLayer is still a local demo app.

- No production backend yet.
- No real SMS verification yet.
- No real email verification yet.
- No subscriptions or payments yet.
- No live ticketing or live organizer messaging yet.

Event and group information is based on local CityLayer data. Users should check organizer details before attending.
