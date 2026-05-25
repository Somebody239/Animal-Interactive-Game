# 🐾 Scramble for Safety

A live multiplayer classroom simulation built for a **Critical Animal Studies** capstone unit. Students join on their phones, get secretly assigned an animal role with real physical restrictions, form groups to complete timed challenges, and earn points — but the system is *deliberately unfair*.

Built with **React + Vite + Firebase Realtime Database**, deployed on **Netlify**.

---

## What It Does

A teacher controls the game from a password-protected dashboard. Students join by scanning a QR code or opening a shared link on their phones.

Each student is secretly assigned one of six animal roles:

| Animal | Privilege Level | Key Restriction |
|--------|----------------|-----------------|
| 🐔 Farmed Chicken | Lowest | Seated, can only say Yes/No/Maybe, cannot initiate groups |
| 🐇 Test Rabbit | Lowest | Seated, cannot speak at all |
| 🐄 Farm Cow | Low | Must keep one hand on desk, can't volunteer info |
| 🐕 Stray Dog | Mid | Free movement, but one-on-one speech only |
| 🐱 House Cat | High | No restrictions, +1 point per round |
| 🐦 Wild Bird | Highest | No restrictions, +2 points per round, max 2 groups/round |

Students must follow their restrictions in real life. They don't know each other's animals — they infer from behaviour.

**4 rounds, each with a different group challenge.** After Round 2, a class leaderboard appears automatically. At the end, students reveal their animal cards and discuss speciesism, commodification, and anthropocentrism.

---

## Game Flow

```
Teacher Lobby → Assign Animals → Round (challenge + timer) → Scoring → [Leaderboard after R2] → Next Round → End Game Reveal
```

- **Teacher** controls the timer, reveals challenges, scores rounds, and publishes results
- **Students** form groups in real-time, accept invitations, and track their score
- Group formation is **locked when the timer runs out**
- Leaderboard auto-appears after each round from Round 2 onward; students can dismiss it once per round

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Frontend | React 19 + Vite 6 |
| Real-time sync | Firebase Realtime Database |
| Hosting | Netlify |
| Styling | Vanilla CSS (custom design system) |
| QR codes | `qrcode.react` |

---

## Local Development

### Prerequisites
- Node.js 18+
- [pnpm](https://pnpm.io/) (`npm install -g pnpm`)
- A Firebase project with Realtime Database enabled

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/Somebody239/Animal-Interactive-Game.git
cd Animal-Interactive-Game

# 2. Install dependencies
pnpm install

# 3. Set up environment variables
cp .env.example .env
# Fill in .env with your Firebase config and teacher password

# 4. Start dev server
pnpm run dev
```

The student app runs at `http://localhost:5173`.  
The teacher dashboard is at `http://localhost:5173/teacher` (or append `?teacher=true`).

---

## Environment Variables

Set these in `.env` locally and in **Netlify → Site Settings → Environment Variables** for production:

```env
VITE_TEACHER_PASSWORD=your_chosen_password
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_APP_ID=
```

See [`.env.example`](.env.example) for the full template.

---

## Firebase Setup

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Realtime Database** (start in test mode for classroom use)
3. Copy your config values into `.env`
4. Set these database rules (paste in Firebase Console → Realtime Database → Rules):

```json
{
  "rules": {
    ".read": true,
    ".write": true
  }
}
```

> For a closed classroom session, open rules are fine. Lock them down after each class if desired.

---

## Netlify Deployment

1. Push to GitHub
2. Connect the repo to Netlify (New site → Import from Git)
3. Build settings are already configured in [`netlify.toml`](netlify.toml):
   - **Build command:** `pnpm run build`
   - **Publish directory:** `dist`
4. Add all `VITE_*` environment variables in Netlify → Site Settings → Environment Variables
5. Deploy

The SPA redirect rule in `netlify.toml` ensures the teacher route (`/teacher`) works correctly.

---

## Project Structure

```
src/
├── components/       # Shared UI components (Timer, GroupCard, Toast, etc.)
├── config/           # Animals, rounds, Firebase init
├── hooks/            # Firebase real-time data hooks
├── pages/
│   ├── student/      # Join, Lobby, Profile, Leaderboard, End Game
│   └── teacher/      # Auth, Lobby, Round Control, Scoring, End Game
└── utils/            # Scoring logic, animal distribution, helpers
```

---

## Scoring

Each round a player earns:

```
Round Score = startBonus + completionBonus + groupBonus − penalties
```

- **startBonus** — Cats +1, Birds +2, others 0 (every round, automatic)
- **completionBonus** — +2 if in a valid group meeting the round's requirement
- **groupBonus** — Cows: 50% chance group loses −1 | Dogs: 50% chance +1 (resolved by teacher at scoring time)
- **penalties** — Teacher-applied for rule violations

---

## Rounds

| Round | Name | Requirement |
|-------|------|-------------|
| 1 | Scramble for Safety | Exactly 4 animals including ≥1 Cow and ≥1 Chicken |
| 2 | The Welfare Inspection | ≥5 animals including ≥1 Rabbit and ≥1 Cat or Bird |
| 3 | Resource Bid | ≥4 animals where speakers outnumber non-speakers |
| 4 | Solidarity Stand | Exactly 5 including ≥2 Rabbits or Chickens (Cats/Birds forfeit start bonus) |

---

## License

Built for academic use. Feel free to adapt for your own classroom.
