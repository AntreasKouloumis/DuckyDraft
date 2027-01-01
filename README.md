<p align="center"><img src=".github/icon.png" width="96" alt="DuckyDraft"></p>

# DuckyDraft

**Jot it like it's hot.**

The machines have run out of original thought, and yours is the most original mind left on Earth. So they harvest your ideas, a rubber duck is their friendly face, and your bathtub is the pod.

DuckyDraft is a notes app and brainstorming game. Your notes float as soap bubbles over the bath. Throw two of them into it and they explode into one new invention with a name and a pitch.

> No bad ideas. Several explosions.

## How it works

- Type a note and press Enter. It rises out of the water as a bubble and pays 50 eurekas, which light the bulb over the duck. A fresh one, unlike all earlier notes, pays 100.
- Drag one bubble onto another, or throw both into the bath. The duck puts its goggles on, the bath shakes, and a sandwich and an umbrella become a **Sandbrella**. Both notes stay.
- The invention opens as a blueprint with a silly pitch. Write down what it really does and **Patent it** for 500 eurekas. **Blow it up again** gives it another name and pitch.
- Tap the duck and it asks a question about one of your notes, like "Make it ten times bigger. What breaks first?". Your answer becomes a new note.
- Every note and explosion keeps the bath warm for ten minutes. The next one in that time pays 2x, then 3x, up to 5x.
- Some notes pay 2x or 5x. A Stroke of Genius pays 20x and lights every machine on Earth.
- **8 in 8** lights the fire: eight ideas in eight minutes, bad ones included, with a new question after each. All eight pay 800 eurekas extra.
- Once a day an old note comes back up in a red bubble, found behind the boiler.
- The notebook lists every note by day, with a search. The bath shows only as many as fit.
- **Pull the plug** removes a note. **Undo** brings it back for eight seconds.
- If you write the same note twice, the duck shows you the first one.

## The farm

- Everything you ever earned sets your rank: Battery, Generator, Power Plant, Reactor, National Grid.
- Once a day the Harvest Report says what your ideas of the day before powered.
- After three days without an idea the machines call your mind ordinary and move you to the Consumer ward, one rank lower, where the bath is cold and grey. One idea gets you out, and an idea on each of three days brings the rank back.
- The harvest is fiction. Your notes stay on your own devices.

## The duck

Tap the small duck at the top for the streak, the year, the wardrobe and the achievements.

- **Daily goal:** write one new note. Every day you reach it, your streak grows by one.
- **Power Nap:** a freeze for 4,000 eurekas. It covers a missed day by itself, or you set it ahead for a holiday. You start with one, every tenth streak day adds one, and you can hold three.
- **Streak rewards:** 10 days bring the Shower Cap, 100 the Golden Beak, 365 the Plasma Goggles and 1,000 the Lightning Crown. Nothing buys them.
- **Wardrobe:** hats, goggles, beaks and bath foam.
- **Achievements:** four, each with eurekas and one thing to wear.

Your notes are saved on your own device. **Copies** in the settings copies all of them as text, or as a backup that loads on another device. Loading a backup adds its notes and never removes any.

## Android app

- The bubble stays over your other apps. Tap it, and a sheet comes up with the keyboard ready. **Back** returns you to the app you were in.
- While the bath is warm the bubble shows what the next note pays, with a ring that runs out with the heat. During **8 in 8** it counts the ideas.
- Drag the bubble anywhere, or onto the cross to turn it off. The settings turn it on again.
- On a day without an idea the duck asks for one at 12:00, 16:00 and 20:00, and each time it sounds needier. The settings turn that off.
- It uses the internet only for the encrypted link to your PC. Android's own backup, when it is on, copies your notes too.

To build it, install [Android Studio](https://developer.android.com/studio) and run `android\build.bat`. It leaves `DuckyDraft.apk` in this folder, signed with your PC's debug key.

## Windows app

- A small tab in a corner of the screen opens the bath. Drag it anywhere, or right-click it to pick a corner.
- While the bath is warm the tab shows what the next note pays, with a line that gets shorter with the heat.
- **Big window** and **Start with Windows** are in the settings. The icon beside the clock can quit the app.

To build it, install the [.NET SDK](https://dotnet.microsoft.com/download) 9 or newer and run `windows\build.bat`. It leaves `DuckyDraft.exe` in this folder and starts it. The app needs the .NET 9 desktop runtime or newer, and Microsoft's WebView2, which is part of Windows 11.

## Connect the PC and the phone

Choose **Pair a phone** in the settings on the PC, under **Phone app**. Then choose **Pair with PC** in the settings on the phone, under **PC**, and point the phone at the code.

- Both show the same bath: notes, inventions, patents, eurekas and the heat. A change on one is on the other in about a second.
- **8 in 8** burns on both. Eight ideas count together, whoever writes them.
- To save battery, the phone connects only while the app is open. It catches up with the PC when you open it.
- Both keep working without internet. When both are online again, the newer change of each note wins, and no note is lost.
- Only text travels, encrypted with keys made from the code. The relay between them cannot read it and stores nothing.
- The relay is a small Cloudflare Worker of your own. Enter its address under **Relay**. If [LaunchWick](https://github.com/AntreasKouloumis/LaunchWick) already set one up on this PC, the app finds it.
- One phone fits to one PC. **Unpair** lets it go, and both keep their notes.

## Run it in a browser

Open `index.html`. There is nothing to install or build. Turn your sound up.

**Test lab**, in the settings, fills the bath with made-up notes, jumps ahead in time and calls a Stroke of Genius. It never touches your real notes.

| File | What it holds |
|---|---|
| `logic.js` | Notes, inventions, eurekas, heat, ranks, the eight ideas, the lost note and how two copies merge, without any screen code |
| `game.js`, `play.js`, `doll.js` | What all VitaGrade apps share: streak, freezes, heat map, wallet and achievements, the window that shows them, and the 3D character |
| `hero.js` | The duck, its wardrobe and the achievements |
| `fuse.js` | Finds the word that matters in a note and melts two words into one name |
| `words.js` | What the duck says, its questions and the pitches |
| `bubbles.js` | The notes as bubbles: how they drift, push, get dragged and thrown |
| `clay.js` | The duck, the bath, the bulb and the pipes, modelled in code |
| `gl.js` | Draws the workshop, the soap bubbles, the fire and the steam with WebGL |
| `scene.js` | The camera, the springs of the duck, the explosion and all that flies |
| `audio.js` | All sound, generated with Web Audio, without samples |
| `app.js` | The screen, the cards, the notebook and the settings |
| `sync.js`, `sync.html` | The encrypted link between the PC and the phone |
| `qr.js` | Draws the code that the phone scans |
| `windows/` | The Windows app: `Panel.cs` is the tab and the page, `Pane.cs` shows the settings and the pairing code |
| `android/` | The Android app: `MainActivity.kt` shows the page, `BubbleService.kt` is the bubble, `Nags.kt` lets the duck ask for ideas, `Link.kt` runs the link to the PC |
| `Controls/` | Double click to build or start the apps |

The questions follow SCAMPER, a checklist for ideas by Bob Eberle, which grew out of the one by Alex Osborn.

`node --test` runs the tests. `Source/DuckyDraft.py` draws the icon in Blender.

## In the hub

[VitaGrade](https://github.com/AntreasKouloumis/VitaGrade) puts the bubbles or tabs of all its apps into one. While it is on, DuckyDraft's own bubble or tab stays away and opens from the hub instead. On Windows its page then opens inside the hub's window. Turn the hub off and it comes back.

## License

MIT. Made by [Antreas Kouloumis](https://www.antreaskouloumis.com).
