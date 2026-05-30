# ☕ AI Morning Briefing

A 5-minute, plain-English AI news digest built for busy professionals. It scans current AI news, rewrites every story without the jargon, scores how much each one actually matters, and tells you what to do about it. The whole thing is tuned for someone running an e-commerce business across European marketplaces.

**[▶ Live demo](https://rizabalci.github.io/ai-morning-briefing/)** (opens in demo mode with sample data)

---

## What it does

Most AI news is either too technical, too hyped, or written for engineers. This turns the daily firehose into something you can read with your coffee and walk away knowing what's worth your attention.

- Pulls current AI stories and rewrites them in everyday language
- Scores each story for urgency and overall impact (1 to 10)
- Flags what each story means for online retail and marketplace sellers
- Gives a concrete action item per story, not just "stay informed"
- Has a dedicated e-commerce spotlight and a daily tool pick
- Lets you ask follow-up questions about any story
- Reads the briefing aloud, saves stories, remembers your settings

## Two ways it runs

**Demo mode** (what you see on the live link): loads a baked-in sample briefing so anyone can explore the full interface without setup. No API, no keys, nothing to configure.

**Live mode** (inside Claude): the app makes a keyless call to Claude with live web search enabled, so it builds a real briefing from current news. This works when the app runs inside Claude's environment, which handles auth. It is not meant to run live on a public web host, by design, since that would mean exposing an API key in the browser.

The app detects where it is running and picks the right mode automatically.

## Features

- **Lite and Full modes** so you can trade speed for depth (2 searches vs 6+)
- **Plain-English rewrites** with tech terms explained in passing
- **Impact scoring** with a visual 1 to 10 bar
- **Sentiment tags** (positive, concerning, neutral, mixed) at a glance
- **Category filters** (business, policy, research, e-commerce, safety, tools, consumer)
- **Search, sort, and three view modes** (full, compact, headline-only)
- **Ask AI** follow-up questions on any story with question history
- **Read aloud** with sequential text-to-speech
- **Bookmarks** that persist between visits
- **Watch topics** you can add and remove
- **30-day history** of past briefings
- **Dark mode** and adjustable font size
- **Installable** as a home-screen app on iPhone and Android (PWA)

## Tech

- Single-file vanilla JavaScript, HTML, and CSS for the standalone PWA. No build step, no framework, no dependencies.
- A React version of the same app for running as a Claude artifact.
- `localStorage` for persistence (bookmarks, settings, history).
- The Web Speech API for read-aloud.
- The `navigator.share` API for native sharing on mobile.
- Editorial newspaper styling with Playfair Display and Source Sans 3.

The standalone version is one `index.html` file. You can open it directly in a browser, host it anywhere static, or add it to your phone's home screen.

## Run it locally

Clone the repo and open the file. That's it.

```bash
git clone https://github.com/rizabalci/ai-morning-briefing.git
cd ai-morning-briefing
open index.html      # macOS
# or just double-click index.html
```

It opens in demo mode out of the box.

## Why I built it

I read a lot of AI news to stay sharp for my e-commerce consulting work, and most of it wasn't written for someone like me. I wanted a single screen that cut the noise and answered one question per story: does this change anything about how I work? Building it was also a way to get hands-on with putting AI inside a real interface rather than just chatting with it.

## Repo contents

| File | What it is |
| --- | --- |
| `index.html` | The standalone PWA. This is what the live demo serves. |
| `ai-morning-briefing.jsx` | The React version for running as a Claude artifact. |

## License

MIT. See [LICENSE](LICENSE).
