<p align="center"><img src=".github/icon.png" width="96" alt="DuckyDraft"></p>

# DuckyDraft

**Jot it like it's hot.**

DuckyDraft is a notes app and brainstorming game. Your notes float as soap bubbles over the bathtub of a mad inventor, who is a rubber duck and always late. Throw two notes into the bath and they explode into one new invention with a name and a pitch.

> No bad ideas. Several explosions.

## How it works

- Type a note and press Enter. It rises out of the water as a bubble and pays 50 watts, which light the bulb over the duck.
- Drag one bubble onto another, or throw both into the bath. The duck puts its goggles on, the bath shakes, and a sandwich and an umbrella become a **Sandbrella**. Both notes stay.
- The invention opens as a blueprint with a silly pitch. Write down what it really does and **Patent it** for 500 watts. **Blow it up again** gives it another name and pitch.
- Tap the duck and it asks a question about one of your notes, like "Make it ten times bigger. What breaks first?". Your answer becomes a new note.
- Every note and explosion keeps the bath warm for ten minutes. The next one in that time pays 2x, then 3x, up to 5x.
- Some notes pay 2x, 5x or, rarely, 20x. That is a Eureka.
- **8 in 8** lights the fire: eight ideas in eight minutes, bad ones included, with a new question after each. All eight pay 800 watts extra.
- Once a day an old note comes back up in a red bubble, found behind the boiler.
- The notebook lists every note by day, with a search. The bath shows only as many as fit.
- **Pull the plug** removes a note. **Undo** brings it back for eight seconds.
- If you write the same note twice, the duck shows you the first one.

Your notes are saved on your own device. **Copies** in the settings copies all of them as text, or as a backup that loads on another device. Loading a backup adds its notes and never removes any.

## Android app

- The bubble stays over your other apps. Tap it, and a sheet comes up with the keyboard ready. **Back** returns you to the app you were in.
- While the bath is warm the bubble shows what the next note pays, with a ring that runs out with the heat. During **8 in 8** it counts the ideas.
- Drag the bubble anywhere, or onto the cross to turn it off. The settings turn it on again.
- It uses the internet only for the encrypted link to your PC. Android's own backup, when it is on, copies your notes too.

To build it, install [Android Studio](https://developer.android.com/studio) and run `android\build.bat`. It leaves `DuckyDraft.apk` in this folder, signed with your PC's debug key.

## Windows app

- A small tab in a corner of the screen opens the bath. Drag it, or choose its place in the settings.
- While the bath is warm the tab shows what the next note pays, with a line that gets shorter with the heat.
- **Big window** and **Start with Windows** are in the settings. The icon beside the clock can quit the app.

To build it, install the [.NET SDK](https://dotnet.microsoft.com/download) 9 or newer and run `windows\build.bat`. It leaves `DuckyDraft.exe` in this folder and starts it. The app needs the .NET 9 desktop runtime or newer, and Microsoft's WebView2, which is part of Windows 11.

## Connect the PC and the phone

Choose **Pair a phone** in the settings on the PC, under **Phone app**. Then choose **Pair with PC** in the settings on the phone, under **PC**, and point the phone at the code.

- Both show the same bath: notes, inventions, patents, watts and the heat. A change on one is on the other in about a second.
- **8 in 8** burns on both. Eight ideas count together, whoever writes them.
- The bubble keeps the phone up to date while the app is closed. Without the bubble, it catches up when you open it.
- Both keep working without internet. When both are online again, the newer change of each note wins, and no note is lost.
- Only text travels, encrypted with keys made from the code. The relay between them cannot read it and stores nothing.
- The relay is a small Cloudflare Worker of your own. Enter its address under **Relay**. If [LaunchWick](https://github.com/AntreasKouloumis/LaunchWick) already set one up on this PC, the app finds it.
- One phone fits to one PC. **Unpair** lets it go, and both keep their notes.

## Run it in a browser

Open `index.html`. There is nothing to install or build. Turn your sound up.

**Test lab**, in the settings, fills the bath with made-up notes, jumps ahead in time and calls a Eureka. It never touches your real notes.

| File | What it holds |
|---|---|
| `logic.js` | Notes, inventions, watts, heat, the eight ideas, the lost note and how two copies merge, without any screen code |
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
| `android/` | The Android app: `MainActivity.kt` shows the page, `BubbleService.kt` is the bubble, `Link.kt` runs the link to the PC |
| `Controls/` | Double click to build or start the apps |

The questions follow SCAMPER, a checklist for ideas by Bob Eberle, which grew out of the one by Alex Osborn.

`node --test` runs the tests. `Source/DuckyDraft.py` draws the icon in Blender.

## License

MIT. Made by [Antreas Kouloumis](https://www.antreaskouloumis.com).
