# Chess Openings Trainer

A chess trainer that runs in the browser. Pick an opening, follow the highlighted next move, drill it from memory, then play it against a bot.

https://azeznassar.github.io/Chess-Openings-Trainer/

![Learning the London System with the next move highlighted](screenshots/learn.png)

## Features

- **34 openings, 80 variations**, from the London System and the Cow to the Ruy Lopez, Sicilian and King's Indian
- **Coaching notes** that explain why each of your moves is played
- **Six bots**, from beginner to full-strength Stockfish 10
- **Setup advice** when the bot leaves the book in system openings such as the London and the Cow
- **Progress tracking** with ticks for learned and mastered openings, and an overall progress bar
- **Daily review** that brings mastered lines back at growing intervals
- **Opening explorer** that shows how the openings and their variations branch
- **Spoken coaching** that reads the notes aloud, with a choice of voice and speed
- **Random opening** button that picks one you haven't started
- **Installable**, and works offline after the first visit
- **Six board colours**
- **QR code sync** to move your progress between devices, with no account and nothing uploaded
- **Export and import** as a file or text
- **Move feedback** in bot games: inaccuracies, mistakes and blunders, plus an evaluation bar
- Drag or click to move, take back, flip the board, step through moves, and search the opening list
- Works on desktop and mobile, with progress saved in your browser

## Modes

### Learn

The next move is highlighted on the board with an arrow, and the coach explains the idea. The other side replies automatically.

![A finished line with options to drill it or play on](screenshots/line-complete.png)

### Drill

Play the line from memory. The move is shown after two misses, and a run with no misses marks the line as mastered.

![Drilling the Caro-Kann from memory](screenshots/drill.png)

### Play bot

Play the opening in a real game. The bot can follow the book or sometimes surprise you, and your next opening move stays highlighted while you are in the book.

![Playing the Cow against a bot](screenshots/play-bot.png)

### Explore

Play any move to see which openings it leads to, or click through the tree of the opening you have selected.

![Exploring how the openings branch](screenshots/explore.png)

### Board colours

Pick from six board colours with the palette button under the board.

![Choosing a board colour](screenshots/board-colours.png)

### On a phone

<img src="screenshots/mobile.png" alt="The trainer on a phone" width="300">

## Progress and review

| Stage | Icon | How you get there |
| --- | --- | --- |
| New | Empty ring | Not started |
| Learning | Part-filled ring | You have started, but not finished every variation |
| Learned | Green tick | Every variation played through to the end |
| Mastered | Gold tick | Every variation drilled with no misses |

Mastered lines come back for review after 1, 3, 7, 14, 30 and then 60 days. A clean run on or after the review day moves a line to the next gap, and a miss brings it back tomorrow.

If you practise two or more days in a row, a flame under the progress bar shows your streak.

Progress is stored in the browser's local storage. To move it to another device, choose **Sync and backup** under the openings list:

- **To a phone:** scan the QR code with the phone's camera. It opens the app with your progress packed into the link.
- **To a computer, or an app installed on an iPhone:** choose **Scan a code** there and point the camera at the code on the other device.

![Syncing progress with a QR code](screenshots/sync.png)

The two are combined, keeping whichever is further along for each line. The progress travels inside the code itself, so nothing is sent to a server. You can also export it as a file or text.

## Install it as an app

- **Chrome or Edge:** open the site and choose **Install app** under the openings list.
- **iPhone or iPad:** open the site in Safari, tap Share, then **Add to Home Screen**.

## Project structure

| File | What it does |
| --- | --- |
| `index.html` | Layout, styles and piece artwork |
| `app.js` | Board, training modes, bot and saved progress |
| `openings.js` | The opening book and coaching notes |
| `stockfish.js` | Chess engine, run in a web worker |
| `chess.js` | Chess rules and move validation |
| `qrcode.js`, `jsqr.js` | Create and read QR codes |
| `sw.js` | Service worker that makes the app work offline |
| `manifest.webmanifest` | App name, colours and icons for installing |
| `icons/`, `fonts/` | App icons and the bundled Rubik font |
| `screenshots/` | Images used in this README |
| `licenses/` | Licence texts for bundled and loaded libraries |

## Add an opening

Add an entry to the `OPENINGS` array in `openings.js`. Each row of `m` is one move in standard notation, then `|`, then an optional note:

```js
{id:'my-opening', name:'My Opening', side:'w', eco:'A00', level:'Easy', tag:'System',
 about:'One or two sentences about it.',
 ideas:['First plan', 'Second plan'],
 lines:[
  {n:'Main line', m:`e4|Why you play this move.
e5|
Nf3|Why you play this one.`},
  {n:'A variation', at:2, m:`Nc3|This line keeps the first 2 half-moves of the main line.`}
 ]}
```

- `side` is the side being taught: `'w'` or `'b'`. End each line on that side's move.
- `at` starts a variation after that many half-moves of the first line.
- `setup` is optional. It lists from-to moves such as `'d2d4 c1f4'`, used for advice when the bot leaves the book.

## Credits

- Engine: [stockfish.js](https://github.com/niklasf/stockfish.js) (Stockfish 10), GPL-3.0
- Rules and move validation: [chess.js](https://github.com/jhlywa/chess.js) 0.10.3, BSD-2-Clause
- Chess pieces and app icon: [Cburnett and Rfc1394](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces/Standard), CC BY-SA 3.0, via [cm-chessboard](https://github.com/shaack/cm-chessboard)
- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) and [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0)
- Font: [Rubik](https://fonts.google.com/specimen/Rubik), SIL Open Font License

This is an independent project and is not affiliated with any chess site.
