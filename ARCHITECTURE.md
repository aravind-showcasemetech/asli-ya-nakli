# Architecture

Asli ya Nakli is one Next.js app on Vercel. The browser runs the call, a few server routes talk to Sarvam AI, and nothing is stored.

## The system

```mermaid
flowchart LR
  subgraph Browser
    UI[Call screen]
    Mic[Microphone and<br/>end-of-speech detection]
    Token[(Encrypted call token)]
  end
  subgraph Vercel["Next.js on Vercel, Mumbai"]
    Pages[Pre-rendered pages<br/>in 11 languages]
    API["/api/call/*"]
    Limits[Usage limits]
  end
  subgraph Sarvam["Sarvam AI"]
    STT[Saaras v4]
    LLM[Sarvam 105B]
    Prism[Prism]
    TTS[Bulbul v4 Flash]
  end
  Pages --> UI
  Mic --> UI
  UI <-->|audio + token| API
  Token --- UI
  API --- Limits
  API --> STT & LLM & Prism & TTS
  Limits -.->|optional| Redis[(Upstash Redis)]
```

## One turn of a call

```mermaid
sequenceDiagram
  participant P as Player
  participant A as /api/call/turn
  participant S as Saaras
  participant J as Prism (referee)
  participant C as 105B Chat (caller)
  participant B as Bulbul
  P->>A: recording + encrypted token
  A->>S: speech to text, language fixed
  S-->>A: words
  Note over A: remove long numbers
  par
    A->>J: gave in, caught it, or neither?
  and
    A->>C: next line and the trick it uses
    C-->>A: line
    A->>B: speak it
  end
  J-->>A: ruling
  alt the player gave in or caught it
    A-->>P: call over
  else
    B-->>A: voice
    A-->>P: line, voice, new token
  end
```

In local testing against the live API, a reply came back in about 1.5 to 3.5 seconds.

## Decisions

### The caller does not judge the player

At first one model both played the caller and judged the player. It labelled "Which bank is this?" as catching the scam. Prism now makes that decision, as typed answers with probabilities, while the caller model only acts. They run at the same time, so the referee adds little waiting.

### Code decides, the model explains

The score, the weak spot and the moments to review are worked out in plain, tested code ([`score.ts`](src/lib/score.ts)). The model only puts them into the player's language, so the same call always gets the same score.

### The call lives in an encrypted token

The conversation is held by the browser in a token encrypted with AES-256-GCM and sent back on each turn. That means:

- no database, and nothing about a player to leak or delete;
- any server can handle any turn;
- nobody can edit the conversation, use the routes as a free chatbot, or read whether a mystery call is a scam;
- "try this moment again" is simply the same token cut back to an earlier line.

The token expires after an hour. An old token can be sent again, so rate limits, not the token, are what cap usage.

### Mystery calls: sometimes the caller is honest

Someone who knows a call is a scam is not really tested. In a mystery call the server picks, at random, one of three callers and whether they are honest. Both versions have the same name and company, so the player must listen to what is asked.

- The honest caller has separate instructions: never ask for a code, money or details, and never hurry anyone. The referee can never rule that a player "gave in" to one.
- After about half the chosen time the honest caller says goodbye, and the player answers: real or fake?
- Doubting an honest caller scores 70. Believing a scammer to the end scores 45 at most.
- What the player reads after an honest call is fixed, translated text, because nothing about it varies.

### Short recordings, not a live stream

Each reply is one recording of at most 28 seconds, inside Sarvam's 30 second limit. This suits serverless functions and recovers easily from a weak connection. The cost is that the player cannot interrupt the caller mid-sentence.

### Model output is checked before use

| Check | Why |
|---|---|
| Matches the schema and length | A reply can be cut short |
| Written in the right script | A report for Odia once came back in English |
| Contains no real company or authority name | Practice must not accuse anyone real |
| The report has real sentences | One came back as "..." |
| The first line is a full sentence | One call opened with a single stray word |

A failed check means another try, up to three. If the report still fails, the player gets the written lesson for each trick instead. If speech fails, the call continues with captions.

## How a call builds up

| Stage | Share of the chosen time | The caller |
|---|---|---|
| Opening | First line | Introduces themselves |
| Story | Up to 25% | Makes it believable |
| Pressure | 25% to 55% | Deadlines, consequences, rewards |
| Ask | After 55% | Asks for the code or the money, changing tricks when refused |

A call stops at 1.35 times its chosen length, and never runs past five minutes. The time is checked when the player replies.

## Usage limits

| Limit | Amount |
|---|---|
| Calls started, per visitor | 15 a day |
| Replies, per visitor | 25 a minute |
| Reports, per visitor | 20 a day |
| Calls started, whole site | 120 a day (`DAILY_CALL_CAP`) |

Visitors are counted by a keyed hash of their address. Without Upstash Redis, each server counts separately, so the limits are only approximate.

## Privacy and safety

- Audio is held in memory for one request, passed to Saaras, and dropped. Sarvam's own data policy applies to what it receives.
- Runs of four or more digits are removed after transcription. Numbers spoken as words are not caught by this; the call ends as soon as the referee sees a code being given.
- Logs contain error types and statuses, never what was said.
- The gaming prize caller, the one children are likeliest to choose, uses excitement and hurry, never fear.

## Code map

| Path | What is there |
|---|---|
| `src/app/(home)` | The landing page at `/`, in English |
| `src/app/[lang]` | The landing page, lessons and Studio in each language |
| `src/app/api/call` | `start`, `turn`, `debrief`, `rewind` |
| `src/lib/server` | Sarvam client, caller, referee, coach, session, limits |
| `src/lib` | Languages, scenarios, scoring, number removal |
| `src/components/landing` | Landing page sections |
| `src/components/Document.tsx` | The page shell: fonts, and the light or dark theme before first paint |
| `src/images`, `public` | Illustrations, and the demo video |
| `src/components/call` | Studio, call screen, browser audio, report |
| `src/i18n` | Text for each language; `en.json` is the source |
| `scripts/translate.mjs` | Translates with 105B, then checks script and meaning with Prism |

### Add a scenario

Add its id to `SCENARIOS` in `types.ts`, its brief to `scenarios.ts`, and its title and caller to `en.json`. Then run `npm run i18n`.

### Add a language with a voice

Add its script and Bulbul voices to its row in `languages.ts`, its name to `scripts/translate.mjs`, and its loader to `src/i18n/index.ts`. Then run `npm run i18n`.

## Known limits

- Most text was translated and checked by Sarvam models, and a few short labels were written by hand. Native speakers still need to read all of it.
- Speech has been tested with generated voices, not yet with real people, noisy rooms or a range of phones.
- The player cannot talk over the caller.
