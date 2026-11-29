# Christmas photobooth

An iPad photobooth for the holiday party. It's plain HTML, CSS and JavaScript, hosted on GitHub Pages.
Photos stay in the iPad's memory only. Nothing is uploaded or saved, and everything is cleared when the booth returns to the home screen.

## Changing things

Everything you'd want to change is in **`js/config.js`**:

| Setting | What it does |
|---|---|
| `headline`, `year` | Text under the photos on the strip ("Merry Christmas", "2026") |
| `designs` | The strip designs, with colors and an optional `headline` for each one |
| `squareSizeInches` | Size of the square ornament photo (default 2) |
| `countdownSeconds` | Countdown before the first photo (default 5) |
| `nextCountdownSeconds` | Countdown before photos 2 and 3 of a strip (default 3) |
| `idleSeconds` | Return to the home screen after this much inactivity (default 60) |
| `printingScreenSeconds` | How long "Your photo is printing" stays up after the print dialog closes |
| `mirrorPhotos` | Make prints match the mirrored preview (default on) |

The home-screen text ("Photos", "Christmas at Gold", "12 December 2026") is in `index.html`.

## Testing on a computer

Add `?demo` to the address to use a fake camera, e.g. `https://<you>.github.io/christmas/?demo`.

## Deploying (GitHub Pages)

1. Push this folder to a GitHub repo named `christmas`.
2. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `(root)` → Save**.
3. After about a minute the booth is live at `https://<your-username>.github.io/christmas/`.

Every later push updates the live site within a minute or so. On the iPad, reload the page to pick up changes.

## Setting up the iPad

1. **Open the site in Safari** and tap a booth button. When Safari asks for the camera, tap **Allow**.
   To stop it asking every time, go to **Settings → Apps → Safari → Camera → Allow** (on older iPadOS: **Settings → Safari → Camera**).
2. **Full screen:** tap Share → **Add to Home Screen**, then open the booth from its home-screen icon. This hides Safari's address bar.
   If the camera doesn't start from the home-screen icon on your iPadOS version, use it in a normal Safari tab instead.
3. **Keep it awake:** the booth asks the iPad to keep the screen on. As a backup, set
   **Settings → Display & Brightness → Auto-Lock → Never** for the party.
4. **Lock it to the booth:** turn on **Settings → Accessibility → Guided Access**. Open the booth, then triple-click the top (or Home) button and tap Start.
   Guests can't leave the app, and you triple-click again to exit.
5. **Sound:** turn the volume up, and make sure the side switch or Control Center isn't on silent. Sound starts after the first tap.
6. Mount it in **portrait** on the tripod, and turn on **portrait orientation lock** in Control Center.

## "Send to my phone"

Guests can send their photo strip or square photo to their own phone, before or after printing.
**Send to my phone** opens the iPad's share sheet. The guest taps **Messages**, types their phone number and taps send. AirDrop also works for iPhones nearby.

- The iPad must be signed in to iMessage (**Settings → Apps → Messages → iMessage** on).
  Photos are sent from that account, so guests will see the iPad's phone number or email as the sender.
- Every photo sent stays in the iPad's **Messages** app. After the party, delete those conversations if you don't want to keep them.
- The button only appears on devices that can share files, which includes iPad Safari.

## Setting up the printer (HP OfficeJet 5200)

1. Put the iPad and the printer on the **same Wi-Fi network**.
2. Load **4×6 photo paper** glossy side down in the input tray, and slide the paper guides in snug.
3. Do a test print from the booth. **Print** opens the iPad's share sheet:
   - Tap **Print**, then choose **Printer: HP OfficeJet 5200 series**
   - Choose **4 x 6 in** paper (under Options or Paper Size) if it's offered, and **1 copy**
   - Tap **Print**
4. Check the test print: the strip sheet should fill the 4×6 with a dashed cut line down the middle.
   The square sheet has two photos with corner cut marks.
5. iOS remembers the printer and paper choices, so later prints are just **Print → Print**.

Strip sheets cut down the dashed line into two 2×6 strips, one for each guest. Square sheets cut along the corner marks.

## Party-day checklist

- [ ] iPad charged, or plugged in, on the tripod in portrait
- [ ] Booth open (home-screen icon or Safari), with Guided Access on
- [ ] Do one test strip and one test square, then check both prints
- [ ] Spare 4×6 photo paper and ink nearby
- [ ] Scissors or a paper trimmer for cutting strips
