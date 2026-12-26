<div align="center">

# Asli ya Nakli

**Real or fake? Answer a practice scam call in your own language, and find out which tricks work on you.**

Built for the Sarvam Year-End Hackathon, December 2026 · Track: Learn a New Skill

### [▶ Try it live](https://asli-ya-nakli.vercel.app) · [Watch the 95-second demo](https://asli-ya-nakli.vercel.app/demo.mp4)

[Architecture](ARCHITECTURE.md) · [Build plan](docs/PLAN.md)

<img src="docs/images/screens.png" alt="The landing page, a bank call in Hindi, and the report afterwards" width="100%">

</div>

## The problem

In 2025, people in India reported losing **₹22,495 crore** to cyber fraud, in more than 24 lakh complaints ([Ministry of Home Affairs](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441)). That is about one complaint every 13 seconds.

Scam callers in India pretend to be the bank, the police, a courier or a recruiter. Most advice about them is a poster to read. But people do not lose money because they never saw the poster. They lose it because a confident voice, in their own language, gives them no time to think.

You cannot learn that from reading. You have to feel it once, somewhere safe.

## What it does

1. **Your phone rings.** Open the [Studio](https://asli-ya-nakli.vercel.app/en/studio) and choose a call: a blocked bank account, a "digital arrest", a stuck parcel, a job offer or a gaming prize.
2. **You talk back.** The caller listens, reacts to what you say, and builds up the pressure for one or three minutes.
3. **It ends the way real calls do.** You hang up, you call it out, or you give in.
4. **You see what happened.** The trick that worked on you, the exact words you said at that moment, and what to say next time.
5. **You try that moment again.** The call goes back to that line, so you can practise the better answer aloud.

**Mystery calls.** If you know a call is a scam, spotting it is easy. So in a mystery call the same caller may be honest or a scammer, and you decide at the end: real or fake? The name gives nothing away. Only what they ask for does. Doubting an honest caller costs little, because checking first is always safe.

It is made for anyone from 10 to 70: large buttons, a caller you can hear, typing if you prefer it, and a light and a dark theme.

## Languages

**Calls and training:** Hindi, Telugu, Tamil, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and English.

**Planned, as written training:** Assamese, Urdu, Nepali, Konkani, Kashmiri, Sindhi, Sanskrit, Santali, Manipuri, Bodo, Maithili and Dogri. Sarvam understands speech in these, but does not yet have a voice for them in Bulbul.

## How it uses Sarvam AI

| Product | Job in the app | Code |
|---|---|---|
| **Saaras v4** | Hears your reply, including mixed English | [`sarvam.ts`](src/lib/server/sarvam.ts) |
| **Sarvam 105B Chat** | Plays the caller, one line at a time | [`caller.ts`](src/lib/server/caller.ts) |
| **Bulbul v4 Flash** | Gives the caller and the coach a voice in 11 languages | [`call.ts`](src/lib/server/call.ts) |
| **Sarvam Prism** | The referee: did you give in, catch it, or just ask? | [`referee.ts`](src/lib/server/referee.ts) |
| **Sarvam 105B** | Explains your call afterwards, and translates the app | [`coach.ts`](src/lib/server/coach.ts) |

## Safe by design

- Every screen of a call says it is practice, and every name and organisation is invented.
- When a caller asks for a code, the app shows a pretend one to use.
- Runs of four or more digits are removed from what you say before the caller model, the referee or the screen sees them (the helpline number 1930 is kept).
- The app stores no recordings and has no accounts or database. Your voice is sent to Sarvam AI to be understood.
- It never phones anyone. The call happens only inside the app.
- The Sarvam key stays on the server, and daily limits protect it.

If you have lost money to a real scam in India, call **1930** straight away.

## Run it

You need Node.js 22 or later and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
git clone https://github.com/aravind-showcasemetech/asli-ya-nakli.git
cd asli-ya-nakli
npm install
cp .env.example .env.local   # then add your SARVAM_API_KEY
npm run dev
```

Open http://localhost:3000. Browsers allow the microphone on `localhost` and on `https` addresses only.

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run typecheck` and `npm run lint` | Static checks |
| `npm run build` | Production build |
| `npm run i18n` | Translates any new text in `src/i18n/en.json` |

## Deploy

Import the repository into [Vercel](https://vercel.com/new) and add `SARVAM_API_KEY`. The functions run in Mumbai (`vercel.json`). To count usage limits across all servers, also add the two Upstash Redis values from [`.env.example`](.env.example).
