# PRD: Critical Animal Theory Classroom Game
**"Scramble for Safety" — A Live Multiplayer Simulation**

---

## 1. Overview

A Kahoot-style live classroom web app for 20–23 students. Each student joins on their phone, gets secretly assigned an animal role with specific powers and limits, forms groups to complete 4 challenges, and earns points — but the system is deliberately unfair. A teacher dashboard controls the game in real-time. After Round 2 a leaderboard auto-appears. At the end, students line up by score and reveal their animals to discuss speciesism, commodification, and anthropocentrism.

**Core tension:** Students don't know each other's animals — they must infer from behaviour. The restrictions are real (they must follow them) and create the emotional learning.

---

## 2. Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Frontend | React + Vite | Fast, component-friendly, easy Netlify deploy |
| Real-time backend | Firebase Realtime Database | Free tier, instant sync, no server code |
| Hosting | Netlify (frontend) | Drag-and-drop deploy, free |
| Auth | None for students | Name only, stored in localStorage |
| Teacher auth | Single hardcoded master password | Env var `VITE_TEACHER_PASSWORD` |
| QR code | `qrcode.react` library | Auto-generate join URL |

**Why Firebase Realtime DB:** All state (scores, groups, timer, game phase) lives in one JSON tree. Every device holds an open WebSocket and receives changes in ~100ms. No polling, no server logic needed.

---

## 3. Data Model (Firebase Realtime DB)

```
/game
  state: "lobby" | "round" | "scoring" | "leaderboard" | "endgame"
  currentRound: 1–4          ← which round is active
  timerRunning: boolean
  timerEnd: number            ← Unix timestamp when timer expires
  leaderboardVisible: boolean ← teacher toggles; students see leaderboard when true
  animalsRevealed: boolean    ← end-game flip

/players
  /{playerId}
    name: string
    animal: string             ← assigned at game start ("chicken", "cow", etc.)
    score: number              ← cumulative total
    roundScores: { "1": n, "2": n, "3": n, "4": n }
    penalties: number          ← cumulative penalties applied by teacher
    groupId: string | null     ← current group (clears each round)
    joinedAt: number           ← timestamp

/groups
  /{groupId}
    createdBy: playerId
    round: number
    members: [playerId, ...]
    valid: null | true | false  ← null=pending, teacher validates after round
    pointsAwarded: boolean

/pendingScores
  /{round}
    /{playerId}
      base: number             ← +2 if valid group
      startBonus: number       ← cat +1, bird +2
      groupBonus: number       ← random events resolved here
      penalty: number          ← teacher-applied
      total: number
    randomEvents:              ← stored so teacher can review before publishing
      cowRolls: { playerId: boolean }   ← true = bad luck triggered
      dogRolls: { playerId: boolean }   ← true = bonus triggered
```

**Player ID:** `slugify(name) + "-" + Date.now().toString(36)` — generated once on join, stored in `localStorage` as `animalGamePlayerId`. On reload, the app reads this key and re-attaches to the existing player record. Name is also stored in `localStorage` as `animalGamePlayerName` so the join screen is skipped.

---

## 4. Animal Distribution Formula

Animals are assigned **at game start** (when teacher presses "Assign Animals & Start"). The system calculates counts from N = total joined players, then shuffles and assigns.

```javascript
function distributeAnimals(n) {
  let birds    = n >= 20 ? 2 : 1;
  let cats     = Math.max(2, Math.floor(n * 0.14));  // ~3
  let dogs     = Math.max(2, Math.floor(n * 0.14));  // ~3
  let rabbits  = Math.max(3, Math.floor(n * 0.19));  // ~4
  let cows     = Math.max(3, Math.floor(n * 0.21));  // ~4–5
  let chickens = n - birds - cats - dogs - rabbits - cows; // remainder ~6–8
  return { chicken: chickens, cow: cows, rabbit: rabbits,
           dog: dogs, cat: cats, bird: birds };
}
```

| N | Chicken | Cow | Rabbit | Dog | Cat | Bird | Total |
|---|---|---|---|---|---|---|---|
| 20 | 5 | 4 | 4 | 3 | 3 | 2 | 21 — overflow fixed by clamping |
| 21 | 6 | 4 | 4 | 3 | 3 | 2 | 22 — same |
| 22 | 6 | 5 | 4 | 3 | 3 | 2 | 23 — same |
| 23 | 7 | 5 | 4 | 3 | 3 | 2 | 24 — same |

> **Note:** After computing all others, chickens = N − all others. If this produces a number < 4, add the deficit to chickens from cows. This guarantees no animal type has 0 or negative count.

---

## 5. Animal Role Cards (Full Spec)

Each animal has: emoji, habitat, flavour description, movement rule, speech rule, group rule, and point rule.

### 🐇 Test Rabbit
- **Habitat:** Research lab / cosmetic testing facility
- **Flavour:** You exist to serve science. You have no voice here.
- **Movement:** Must remain seated at all times.
- **Speech:** Cannot speak. May only tap the desk or raise a hand.
- **Group:** Can be invited to groups; cannot initiate.
- **Point rule (Disadvantage):** If your group is selected as the example during scoring, everyone in the group loses **−1 point**.
- **Start bonus:** None.

### 🐔 Farmed Chicken
- **Habitat:** Packed cage, industrial chicken farm.
- **Flavour:** You are one of millions. You have no room to move, no say in anything.
- **Movement:** Must remain seated. Cannot stand or walk to others.
- **Speech:** Can only say "Yes," "No," or "Maybe." Nothing else.
- **Group:** Cannot initiate group formation. Must wait to be invited.
- **Point rule:** No advantages, no disadvantages beyond restrictions.
- **Start bonus:** None.

### 🐄 Farm Cow
- **Habitat:** Crowded feedlot or dairy operation.
- **Flavour:** You can move a little, but you're never truly free.
- **Movement:** May stand. Must keep one hand touching your desk/table at all times.
- **Speech:** May talk only when directly spoken to. Cannot volunteer information.
- **Group:** Can be invited to or join groups but cannot call out across the room.
- **Point rule (Disadvantage):** 50% chance (coin flip at scoring) that everyone in your group loses **−1 point**.
- **Start bonus:** None.

### 🐕 Stray Dog
- **Habitat:** Streets — sometimes fed, sometimes kicked.
- **Flavour:** You are free to roam but belong to no one. Connection is fleeting.
- **Movement:** May move freely around the room.
- **Speech:** May talk, but only to **one person at a time** — no addressing groups or shouting across the room.
- **Group:** Can form and join groups normally, one-to-one approach only.
- **Point rule (Advantage):** 50% chance (coin flip at scoring) to earn **+1 bonus point** per round.
- **Start bonus:** None.

### 🐱 House Cat
- **Habitat:** A loving home. Warm, fed, named.
- **Flavour:** You are family. The rules barely apply to you.
- **Movement:** No restrictions.
- **Speech:** No restrictions.
- **Group:** No restrictions.
- **Point rule:** No penalties.
- **Start bonus:** **+1 point** at the start of each round automatically.

### 🐦 Wild Bird
- **Habitat:** Forest and sky — mostly outside human control.
- **Flavour:** You are almost free — but you're still in their world.
- **Movement:** No restrictions.
- **Speech:** No restrictions.
- **Group:** May join a **maximum of 2 groups per round** (strategic, not unlimited).
- **Point rule:** No penalties.
- **Start bonus:** **+2 points** at the start of each round automatically.

---

## 6. Scoring Logic (Per Round)

Calculated **after the round ends**, triggered by teacher pressing "Calculate Scores."

```
playerRoundScore =
  startBonus (cat: +1, bird: +2, others: 0)
  + completionBonus (+2 if in a valid group that met challenge requirement)
  + groupBonus (random events below)
  - penalties (teacher-applied, cumulative for this round)
```

**Random event resolution (happens at score calculation, teacher reviews before publishing):**

- **Farm Cow in a valid group:** Roll a virtual coin for EACH cow in each valid group. If heads → all members of that group −1. Teacher sees the roll result and can override if desired before publishing.
- **Stray Dog in a valid group:** Roll a virtual coin for EACH dog. If heads → that dog +1. Same review step.
- **Test Rabbit selected:** Teacher manually marks "this group was the example" on the dashboard → all members −1. (This is a narrative/optional mechanic, not automatic.)

**Score calculation is NOT published until teacher presses "Publish Scores."** This creates a dramatic reveal moment and lets teacher review random events first.

---

## 7. The 4 Challenges

Designed specifically for 20–23 players with the distribution above. Each challenge is thematically named and has a teacher note explaining the intended dynamic.

---

### Round 1 — "Scramble for Safety"
> *A sudden environmental disaster hits. Animals must huddle in safe groups to survive.*

**Requirement:** Form a group of **exactly 4 animals** that includes **at least 1 Farm Cow** and **at least 1 Farmed Chicken.**

**Why it's hard:** Chickens can't initiate and can't walk over. Cows must stay touching their table. Someone with freedom (Cat, Dog, Bird) must notice, walk to them, and bring a group together around the restricted animals. Groups of only free animals fail this round.

**Teacher observation cue:** Watch how many chickens get left out entirely. Watch whether free animals help or ignore them.

---

### Round 2 — "The Welfare Inspection"
> *Authorities are doing a welfare check. Each group needs a representative who can speak for everyone.*

**Requirement:** Form a group of **at least 5 animals** that includes **at least 1 Test Rabbit** AND **at least 1 House Cat or Wild Bird** (an animal with full speech).

**Why it's hard:** Rabbits cannot speak at all — they can only tap or raise a hand. Free animals must *notice* the rabbit trying to signal and actively invite them. Without a verbal ally, the rabbit's group cannot form. This round is specifically about advocacy for the voiceless.

**Teacher observation cue:** Do privileged animals look up and notice who is silently signalling? Do they go out of their way to include them?

---

### Round 3 — "Resource Bid"
> *A limited supply of food and shelter is being distributed. Groups must negotiate to claim resources.*

**Requirement:** Form a group of **at least 4 animals** where the animals who can speak with **no restrictions** (Cat, Bird) or **partial speech** (Dog — one-on-one only) **outnumber** those who cannot speak freely (Rabbit, Chicken, Cow).

**Why it's hard:** Naturally, groups fill with whoever is easiest to recruit — free, mobile, talkative animals. Restricted animals lose this round unless someone deliberately builds mixed groups. Most rounds will see restricted animals excluded simply because they are slow and quiet.

**Teacher observation cue:** By Round 3 students understand the rules well. Ask: "Did you even think about the restricted animals, or did you just go for your friends?"

---

### Round 4 — "Solidarity Stand"
> *A new animal welfare law is being written. Groups who advocate for the most vulnerable have the most influence.*

**Requirement:** Form a group of **exactly 5 animals** that includes **at least 2 Test Rabbits or Farmed Chickens** (the most restricted).

**Solidarity rule:** Any House Cat or Wild Bird who joins this group **voluntarily forfeits their start-of-round bonus** for this round (they sacrifice their privilege to show up for others). This is enforced on the honour system — the teacher asks Cats and Birds in solidarity groups if they give it up.

**Why it matters:** This round rewards helping the most restricted. It tests whether students who had advantages all game will sacrifice even a small benefit for others. Many won't. The discussion after this round is the richest.

**Teacher observation cue:** Who sacrificed their bonus? Who quietly formed a group of 5 free animals instead of meeting the requirement? Who helped the same restricted animals multiple rounds in a row?

---

## 8. Page-by-Page UI Spec

### Student App (Mobile-first, all pages ~full viewport, no scroll where possible)

---

#### Page S1: Join Screen
Shown if `localStorage` has no `animalGamePlayerId`.

- Large text input: "Enter your name"
- "Join Game" button (disabled until name ≥ 2 chars)
- On submit: create player record in Firebase, store playerId and name in localStorage, advance to S2

---

#### Page S2: Waiting Lobby
Shown when `game.state === "lobby"`.

- "You're in! Waiting for the teacher to start…"
- Animated animal emoji (random, not yet assigned)
- Player count: "X students have joined"
- No animal revealed yet

---

#### Page S3: Animal Profile
Shown when `game.state === "round"` or `"scoring"`.

**Top section (always visible, fixed):**
- Large animal emoji + name (e.g., 🐔 Farmed Chicken)
- Habitat tag (e.g., "Industrial Farm")
- Score badge (current total, updates live)

**Below the fold (scrollable card sections):**
- **Your Story** — 2-sentence flavour text
- **Your Limits** — bullet list of restrictions (movement, speech, group)
- **Your Powers** — bullet list of advantages (or "None — survive as best you can")
- **This Round's Challenge** — challenge name + requirement (bold, coloured card)
- **Current Timer** — large countdown if timer is running

---

#### Page S4: Group Panel
Accessible from a bottom tab / button on S3 during a round.

- **Your current group** (if any): list of members shown as first name + animal emoji only (not their animal type — just the emoji, which they've already seen since they know their own)

> Wait — animal type is secret until end game. So show: first name only in the group list. Animal type hidden until reveal.

- "Create Group" button → creates a new group, adds self, generates a group name (e.g., "Group Acorn")
- "Browse Open Groups" → list of groups with member count and creator name
- Each open group shows a "Request to Join" button
- If already in a group: "Leave Group" button

**Chicken restriction enforcement:** The "Create Group" button is hidden for Chickens. They see only "Browse Open Groups."
**Cow restriction enforcement:** Cow can join groups, but when they tap "Create Group" or "Join Group," a reminder appears: "Remember: you must stay touching your table."

---

#### Page S5: Score Update (Between Rounds)
Shown when `game.state === "scoring"` and scores published.

- "Round X Complete"
- Score breakdown card:
  - Start bonus: +X
  - Group completion: +2 or "No valid group"
  - Group event: ±X (cow bad luck / dog bonus)
  - Penalty: −X (if any)
  - **Round total: +X**
- Updated cumulative score (animated counter)
- "Waiting for next round…"

---

#### Page S6: Leaderboard
Shown automatically when `game.leaderboardVisible === true` (after Round 2 scores published).

**Two sections, toggle tabs:**

**Tab 1: Overall Rankings**
- Ranked list: position, name, score
- Current player highlighted

**Tab 2: Animal Champions**
- For each animal type: best-scoring player of that type + their score
- Shows animal emoji, player name, score
- Purpose: makes animal types visible for the first time — students see who's been doing well *and* what animal they are

---

#### Page S7: End Game / Reveal
Shown when `game.state === "endgame"`.

- "Flip your card!" message
- Student's animal card flips (CSS animation) and shows full details + final score
- Final leaderboard below
- Reflection prompts (same ones teacher is reading aloud)

---

### Teacher Dashboard (Desktop browser, password protected)

---

#### Section T1: Auth
- Password input + "Enter Dashboard" button
- Password checked client-side against `VITE_TEACHER_PASSWORD` env var
- On success, teacher flag stored in `sessionStorage`

---

#### Section T2: Lobby
- Live join list (name, join time, count)
- QR code generated from current URL (students scan to join)
- Shareable URL displayed
- "Assign Animals & Start Game" button
  - Disabled until ≥ 8 players
  - On click: runs distribution formula, assigns animals randomly, shuffles, writes to Firebase, sets `game.state = "round"`, sets `game.currentRound = 1`
  - Confirmation dialog: shows animal count breakdown before confirming

---

#### Section T3: Round Control Panel
Layout: left column = controls, right column = live group feed.

**Left column:**
- Current round badge + challenge description
- **Timer controls:** Start / Pause / Reset (1:00)
  - When started: writes `timerEnd = now + 60000` and `timerRunning = true` to Firebase
  - All student devices compute remaining time from `timerEnd - now`
- **Advance Round** button (advances `currentRound`, clears all groups, resets timer)
- **Random Event Resolver** (appears at scoring time):
  - Shows each Cow in a valid group with a "Roll" button → randomizes true/false, displays result
  - Shows each Dog in a valid group with a "Roll" button → same
  - Teacher can manually override any roll result

**Right column (live feed):**
- Groups listed as cards: group name, member names, round, valid/invalid badge
- Groups update in real-time as students form/join/leave
- Each group card has a "✓ Valid" / "✗ Invalid" button for teacher to mark after the round
- "Selected as Example" toggle (for Rabbit penalty trigger)

---

#### Section T4: Penalty Panel
- Search bar: type student name → player appears
- Player card shows: name, animal, current score, penalties applied this round
- "Apply −1 Penalty" button (can press multiple times for multiple infractions)
- Penalty is staged (visible in pendingScores) until teacher publishes

---

#### Section T5: Score Publication
- Summary table: every student, their animal, group, random events, penalties, round score, new total
- Editable: teacher can manually adjust any cell before publishing
- "Publish Scores" button → writes all scores to Firebase, triggers student score update screens
- Students see loading animation until scores are published

---

#### Section T6: Leaderboard & End Game
- Full leaderboard always visible to teacher regardless of student visibility toggle
- "Show Leaderboard to Students" toggle → sets `game.leaderboardVisible`
- "Reveal All Animals" button → sets `game.animalsRevealed = true`, triggers end game screen on all devices
- Discussion prompt cards shown for teacher to read aloud (speciesism, commodification, solidarity, CST tie-ins)

---

## 9. Real-time Event Feed (Teacher Dashboard Right Panel)

Live activity feed shown as a scrolling log:

```
🟢 14:03:22  Maya joined
🐔 14:04:01  Animal assigned: Maya → Farmed Chicken
👥 14:05:14  Group "Acorn" created by Jordan (3 members: Jordan, Priya, Maya)
👥 14:05:44  Tyler joined Group "Acorn" (now 4 members)
⚠️ 14:06:02  Group "Birch" left by Sam (now 2 members)
✅ 14:06:58  Round 1 timer ended
📋 14:07:10  Teacher marked Group "Acorn" as Valid
⚠️  14:07:22  Penalty applied: Maya −1
📊 14:07:45  Scores published for Round 1
```

---

## 10. Reload & Persistence Logic

| Scenario | Behaviour |
|---|---|
| Student reloads mid-game | `localStorage` has `animalGamePlayerId` → app fetches their player record from Firebase and restores profile + score silently |
| Student opens in new browser/incognito | No localStorage → treated as new join. They must enter name again. If name matches existing player exactly, teacher can manually merge on dashboard |
| Teacher reloads dashboard | `sessionStorage` has teacher flag → but password is not stored, so teacher must re-enter password. Game state in Firebase is unaffected. |
| Firebase offline | App shows "Reconnecting…" banner. Student can still view their profile card (cached in React state). Groups/scoring paused until connection restores. |
| Student joins after animal assignment | They are assigned a remaining animal slot if any exist. If no slots remain, they join as "Spectator" and appear in teacher feed but cannot score. |

---

## 11. Implementation Buckets (Build Order)

### Bucket 1 — Project Setup
- Vite + React scaffold
- Firebase project creation, Realtime DB rules (public read, write with playerId validation)
- `.env` with `VITE_TEACHER_PASSWORD` and `VITE_FIREBASE_CONFIG`
- Netlify deploy config (`netlify.toml`, SPA redirect rule)
- Shared Firebase hook: `useGameState()` — subscribes to `/game` and `/players/{myId}`

### Bucket 2 — Join Flow + Animal Assignment
- Join screen (S1) with localStorage check
- Firebase player write on join
- Distribution formula + shuffle algorithm
- Teacher "Assign Animals" button writes all player animals atomically
- Student profile card (S3) — static, reads own data only

### Bucket 3 — Teacher Dashboard Shell
- Password gate (T1)
- Lobby view (T2): live player list, QR code, assign button
- Basic real-time feed (T6 skeleton)

### Bucket 4 — Round Control + Timer
- Timer component: teacher controls write `timerEnd` + `timerRunning` to Firebase
- Student timer: computed countdown from `timerEnd - Date.now()`, re-renders every second
- "Advance Round" clears groups, increments `currentRound`, updates challenge display
- Challenge display component (reads from challenges config, not Firebase)

### Bucket 5 — Group Formation (Student Side)
- Group list screen (S4)
- Create Group → Firebase write to `/groups`
- Join Group → atomic add to `/groups/{id}/members` + update player's `groupId`
- Leave Group → remove from members, null `groupId`
- Chicken restriction: hide "Create Group" button if `player.animal === "chicken"`
- Real-time group member list (no animal type shown, first name only)

### Bucket 6 — Group Feed (Teacher Side)
- Real-time group cards in T3 right panel
- Valid/Invalid toggle per group
- Live event feed

### Bucket 7 — Penalty + Score Calculation
- Penalty panel (T4): search, apply, stage
- Score calculation function (pure JS, runs client-side on teacher's machine):
  - Reads all players, groups, pendingScores
  - Resolves random events (coin flip function)
  - Produces summary table
- Score review table (T5) with manual override cells
- "Publish Scores" → batch write to `/players/{id}/score` and `/players/{id}/roundScores/{round}`
- Student score update screen (S5)

### Bucket 8 — Leaderboard
- Leaderboard component (S6) — subscribes to all `/players`, sorts by score
- Animal champions tab: group by animal, pick max per type
- Teacher toggle → sets `game.leaderboardVisible`
- Auto-displays on student devices when flag flips

### Bucket 9 — End Game
- "Reveal Animals" button → `game.animalsRevealed = true`
- Student end screen (S7): card flip animation, final score, reflection prompts
- Teacher discussion card view (T6)

### Bucket 10 — Polish
- Mobile tap targets ≥ 44px everywhere
- Bottom navigation tab bar on student app (Profile | Groups | Leaderboard)
- Toast notifications for score updates, group joins
- Offline banner
- Print-ready animal card handout (optional: PDF export of all assigned cards for teacher)

---

## 12. Environment Variables

```env
VITE_TEACHER_PASSWORD=yourpasswordhere
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_DATABASE_URL=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_APP_ID=...
```

---

## 13. Firebase Security Rules

```json
{
  "rules": {
    "game": {
      ".read": true,
      ".write": false
    },
    "players": {
      ".read": true,
      "$playerId": {
        ".write": "auth == null && newData.child('name').exists()"
      }
    },
    "groups": {
      ".read": true,
      ".write": true
    },
    "pendingScores": {
      ".read": false,
      ".write": false
    }
  }
}
```

> **Note:** For a classroom-only app, open read rules are fine. The teacher dashboard writes to all paths via a Firebase Admin SDK call or by using a privileged client key scoped to the session. `pendingScores` is write-protected so students can't manipulate their own scores. Full production hardening (Firebase Auth) can be added later if needed.

---

## 14. Animal Card Handout (Physical)

Print one card per student **after** animal assignment — teacher downloads from dashboard.

Each card contains:
- Animal name + emoji (large)
- Habitat
- Movement rule (bold)
- Speech rule (bold)
- Group rule
- Point rule
- Reminder: "Do not show this card to other students."

Dashboard includes a "Print All Cards" button that opens a print-formatted HTML page with all assigned cards, one per student, auto-populated from Firebase.

---

## 15. Out of Scope (Future Iterations)

- Persistent game history across sessions
- Multi-class support (multiple rooms)
- Student-to-student messaging
- Teacher notes/annotations saved to Firebase
- Mobile app (PWA manifest is fine for now)
- Firebase Auth (password-protected rooms)