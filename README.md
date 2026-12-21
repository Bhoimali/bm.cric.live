# BM CRIC LIVE — Mobile Responsive Sports Website

This is a Firebase-backed starter website for BM CRIC LIVE. It includes a public match centre, YouTube live embed, tournament/team/player sections, email-password login, basic admin/scorer console, starter cricket scoring buttons, and basic kabaddi point entry.

## 1. Publish to GitHub / Vercel
1. Create a GitHub repository, for example `bm-cric-live`.
2. Upload all files in this folder to the repository root.
3. Import the repository into Vercel and deploy. No build command is required; output directory is `.`.
4. Add your own domain later if required.

## 2. Firebase setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web App and copy its config into `firebase-config.js`.
3. Enable **Authentication > Sign-in method > Email/Password**.
4. Create a **Cloud Firestore** database.
5. Publish the contents of `firestore.rules` in Firestore Rules.
6. In Authentication, create the first admin account with email/password.
7. Copy that user's UID. In Firestore create collection `users`, document ID exactly that UID, fields:
   - `role` = `admin`
   - `name` = `BM CRIC LIVE Admin`
8. Create additional scorer accounts in Authentication. An admin must create `users/{scorerUid}` with `role` = `scorer`.

Firebase web config is public client configuration, not a server secret. Firestore Security Rules protect the data. Do not put service-account keys in this website.

## 3. Firestore collections
- `users/{uid}`: `role`, `name`
- `matches/{matchId}`: `teamA`, `teamB`, `tournament`, `venue`, `matchType` (`Cricket` or `Kabaddi`), `status` (`upcoming`, `live`, `completed`), `runs`, `wickets`, `overs`, `balls`, `secondRuns`, `youtubeUrl`, `commentary`, `events[]`, `createdAt`, `createdBy`
- `tournaments/{id}`: `name`, `format`
- `teams/{id}`: `name`, `city`
- `players/{id}`: `name`, `role`, `runs`

## 4. Important limitations before real tournament use
This package is a working starter / MVP, not yet a full CricHeroes-equivalent production platform. Cricket scoring currently covers basic run, wicket, wide and no-ball entries, but does not yet implement complete innings, batter/bowler scorecards, strike rotation, dismissal types, over/innings transitions, DLS, super overs, partnerships, fall of wickets, or a full ball-event audit ledger. Kabaddi point buttons are only basic team-point counters; official raid clock, player-on-court state, tackle/bonus/super tackle, revival, substitutions, cards, halves and tie-break logic are not implemented yet.

The current undo is a simple last-state rollback and is not an immutable audit system. Before official competitive use, add:
- Server-side Cloud Functions / trusted scoring API and transaction validation
- Append-only event log with scorer identity and timestamps
- Per-match lock / concurrent scorer protection
- Full scorecard and match-state engine with tested rules
- Firebase App Check, backups, monitoring, abuse protection
- Admin audit logs, role-management UI, data export and privacy/consent flows
- Proper YouTube stream URL validation and stream status handling

## 5. YouTube video overlay clarification
The match centre embeds the YouTube stream and displays the live scoreboard on the same webpage. This webpage overlay is **not burned into the actual YouTube broadcast**. To show the scoreboard inside the actual YouTube video, use OBS (or a similar broadcast encoder) with a browser-source scoreboard overlay connected to a secured live scoring feed. A separate overlay page / authenticated feed needs to be built for that production workflow.

## 6. Deploy safety
Do not deploy with placeholder Firebase config. Test with dummy matches first. Restrict admin accounts, verify all rules, and do not use real tournament scoring until the full scoring engine and server-side validation have been implemented and tested.
