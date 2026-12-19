# PassRoom

Live app: [passroom-six.vercel.app](https://passroom-six.vercel.app) ([Open demo room](https://passroom-six.vercel.app/room/DEMO))

One calm room for real-life plans. No accounts, no dead group chats, no app install required. Share a 4-digit code or QR link, vote in one tap, split who brings what, and let the room clear automatically after 24 hours.

Built for the Plus Mobile Hackathon as a fast, offline-first, mobile-first Progressive Web App.

## Screenshots

| Home | Live Room | A+ Easy View |
| --- | --- | --- |
| ![PassRoom home screen on 390px mobile](public/screenshots/mobile-home.png) | ![PassRoom live demo room on 390px mobile](public/screenshots/mobile-room.png) | ![PassRoom room with A+ Easy View high contrast](public/screenshots/mobile-easy-view.png) |

### Desktop 2-Phone Mirror

Open PassRoom on a laptop (`>= 1024px`) and click **Open 2nd Phone Mirror** to test two independent phones side by side with live updates and non-blocking activity whispers.

![PassRoom desktop preview showing two synced phones side by side](public/screenshots/desktop-2phone-sync.png)

## Features

- **4-digit rooms and live demo**: Create a 24-hour room in seconds with optional starter chips (`Dinner`, `Meetup`, `Trip`, `Family`), join with a 4-digit code, or jump straight into `/room/DEMO`.
- **Atomic quick votes**: One tap to vote, tap another option to switch (one vote per device per poll). Progress bars and leading indicators update live across devices.
- **Who's bringing what**: Single-column checklist with one-tap check-off and one-tap claim pills showing first names.
- **Offline-first sync**: Shows `Saved offline · Will sync` when offline or when local writes are pending. Works with Firebase Firestore (Spark Free Plan) via `persistentLocalCache` and `runTransaction`, or out of the box with `localStorage` + `BroadcastChannel` when Firebase keys are not configured.
- **Share sheet**: Scannable QR code, large monospace room code with one-tap copy, link copy, WhatsApp deep link, native `navigator.share` when supported, and plain-text summary copy.
- **A+ Easy View**: Persistent high-contrast mode (`WCAG AAA` black-on-white, 2px borders, `>= 56px` tap targets, scaled typography) with one-tap `Listen` / `Stop` readout via `window.speechSynthesis` where supported.
- **Zero native popups**: Every action uses accessible bottom sheets with Escape and backdrop dismissal.

## Architecture

- `src/app/page.tsx` and `src/components/HomeClient.tsx`: Entry screen (`/`).
- `src/app/room/[code]/page.tsx` and `src/components/RoomClient.tsx`: One-glance room screen (`/room/[code]`).
- `src/lib/roomStore.ts`: Interchangeable `RoomRepository` with `firestoreAdapter` (atomic transactions + `onSnapshot` metadata changes) and `localBroadcastAdapter` (zero-config local preview fallback).
- `src/lib/firebase.ts`: Incognito-safe Firestore initialization falling back cleanly to in-memory `getFirestore(app)` when IndexedDB persistence is unavailable.
- `src/lib/sanitize.ts`: Input trimming, length bounds, `https://` map URL enforcement, countdown formatting, and summary generation.
- `src/components/DesktopShell.tsx`: Framed `390px` desktop preview with live QR code and independent `?mirror=1` second phone iframe.
- `firestore.rules`: Validates room code format, field shapes, lengths, `https://` map links, immutable metadata fields, and blocks arbitrary deletions.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Without `.env.local`, PassRoom runs cleanly in local preview mode with live cross-tab and 2-Phone Mirror sync.

## Connecting Firebase Spark (Free Plan)

PassRoom stays strictly on the free Firebase Spark Plan (no Cloud Functions, no Blaze billing required).

1. Copy `.env.example` to `.env.local` and fill in your six `NEXT_PUBLIC_FIREBASE_*` Web App keys.
2. Link your project in `.firebaserc` and deploy security rules:

```bash
firebase deploy --only firestore:rules
```

Once `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_API_KEY`, and `NEXT_PUBLIC_FIREBASE_APP_ID` are set, PassRoom switches automatically from local preview to Cloud Firestore with offline caching.

## Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
```

## License

MIT — see [LICENSE](LICENSE).
