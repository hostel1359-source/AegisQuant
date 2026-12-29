<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo/logo-dark.png">
    <img src="docs/logo/logo-light.png" alt="AegisQuant" width="420">
  </picture>
</h1>

<p align="center"><strong>A Solana meme-coin trading agent that looks for reasons to say no.</strong></p>

AegisQuant scores sixteen meme coins about every two seconds and only buys the ones that clear a confidence gate and its hard safety rules. It trades with paper money, explains every decision, and lets you fake a scam on any coin to watch the agent refuse it.

![The Coins page: coins sorted into Buy signals, Watching and Blocked](docs/screenshots/coins.png)

> **Paper-trading prototype, built for a university hackathon.** It never sends a transaction. It is not financial advice.

## What it does

| Page | What you can do there |
| --- | --- |
| **Coins** | See every coin sorted by the agent's verdict: Buy signals, Watching or Blocked. Buy with one click, or switch to a sortable table. |
| **Trade** | Read the chart with the agent's own trend channel, support, resistance and targets. Drag it to go back to older candles, zoom in or out, and jump back to live. Buy or sell next to it, and see why the coin got its score. |
| **Signals** | Follow what the agent did, the price at that moment, and how far it has moved since. |
| **Portfolio** | See open and closed trades side by side, with what you paid, what it is worth and the profit in dollars. The balance chart marks every finished trade. |
| **Agent** | Turn autopilot on or off, set the trading rules, and attack a coin. |

### Trade

![The Trade page: coin list, candlestick chart, safety checks and the buy panel](docs/screenshots/trade.png)

### Attack a coin

Choose a coin, then **Pull liquidity** or **Fake volume**. The score collapses and buying is blocked, in the interface and in the API.

![The Agent page: WIF is blocked at 19% after its liquidity is pulled](docs/screenshots/attack.png)

<details>
<summary><strong>More screenshots</strong>: Signals, Portfolio and phone</summary>

![The Signals page: a feed of what the agent did](docs/screenshots/signals.png)

![The Portfolio page: balance over time, with open and closed trades side by side](docs/screenshots/portfolio.png)

<img src="docs/screenshots/phone.png" alt="The Coins page on a phone" width="320">

</details>

## Run it

You need [Node.js](https://nodejs.org) 20 or newer. There are no API keys to set up.

```bash
git clone https://github.com/hostel1359-source/AegisQuant.git
cd AegisQuant
npm install
npm run dev
```

Then open **http://127.0.0.1:5173**.

On Windows you can double-click `start.bat` instead. It installs what is missing, starts everything and opens the page.

The website uses port 5173 and the API uses port 3001, so both need to be free.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the website together |
| `npm run typecheck` | Checks the TypeScript code |
| `npm run build` | Builds the website into `dist/` |
| `npm start` | Serves the built website and the API together, on one port |

## Put it online

It runs as one Node.js web service, for example on [Render](https://render.com):

| Setting | Value |
| --- | --- |
| Build command | `npm install && npm run build` |
| Start command | `npm start` |

The host's `PORT` is picked up on its own and there are no secrets to add. Everyone who opens the site shares the same paper account.

## How it decides

**1. Six weighted checks add up to 100 points.**

| Check | Points | Passes when |
| --- | ---: | --- |
| Mint authority revoked | 20 | Nobody can create more coins |
| Freeze authority off | 18 | Nobody can freeze wallets |
| Enough liquidity | 18 | The pool holds at least $250K |
| Many real traders | 14 | At least 500 wallets traded in the last hour |
| More buyers than sellers | 15 | At least 54% of the last 5 minutes' trades are buys |
| Trend beats random | 15 | The trend slopes up, price holds near its average, and it beats 60 shuffled copies of the same price moves |

**2. Market signals adjust the score.** Trading above VWAP or strong buying adds points. An overheated RSI or a falling trend takes them away. The result stays between 8 and 91.

**3. Hard rules come last.** The agent buys only if the coin passes the safety rules, the score reaches the gate (70 by default), the trend slopes up, the price is near or above EMA 20 and the coin is not overheated.

**4. Every trade has an exit.** A take-profit at 1.5x or 2x and a stop 15% below entry are set the moment it opens. Autopilot holds at most three positions.

The score is a rule-based rating. It has not been tested against past results, so 90% does not mean nine trades out of ten will win.

## What is real and what is simulated

| Part | Status |
| --- | --- |
| Price, liquidity, volume, market cap, logos | **Real**, from DexScreener about every 20 seconds |
| Buy and sell counts | **Real** at each refresh, with small simulated changes in between |
| Price moves between refreshes | **Simulated** |
| Chart history | **Simulated**, scaled to the real price |
| Mint and freeze authority | **Placeholder.** They always pass unless you run an attack. They are not read from the blockchain yet |
| Wallets traded in the last hour | **Placeholder.** A fixed number per coin |
| Starting trades and profit | **Sample data**, so the pages are not empty on first run |
| Phantom wallet | Connecting is real. Swaps are only recorded in the app and never sent |
| Jupiter swap quote | Tries Jupiter first and shows an estimate when it cannot be reached |

If DexScreener cannot be reached, the app keeps running on simulated prices and says so in the status bar.

### Next steps

- Read mint and freeze authority from the blockchain
- Use real candles and real wallet counts
- Move to Jupiter's current quote API
- Test the score against past data

## How it is built

- **Website:** React 19, TypeScript, Vite and Tailwind CSS. The chart is drawn on a plain canvas.
- **API:** Node.js and Express. It streams updates to the browser with server-sent events.
- **Storage:** none. Everything lives in memory, so restarting the API resets the paper account.

```text
server/index.mjs     market feed, scoring, autopilot and API
src/App.tsx          live data and actions
src/pages/           one file per page
src/components/      chart, buy panel, tables and wallet window
src/hooks/           page routing and theme
```

## Credits

Market data from [DexScreener](https://dexscreener.com). The Archivo typeface is used under the [SIL Open Font License](src/assets/fonts/OFL.txt). Coin names and logos belong to their owners.
