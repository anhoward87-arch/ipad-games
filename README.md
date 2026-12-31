# iPad Games

Touch versions of the games in [quest-vr-games](https://github.com/anhoward87-arch/quest-vr-games). The headset versions stay in
that repository; nothing here changes them.

| File | Game | How it plays by touch |
|---|---|---|
| `index.html` | Launcher | Tap a picture |
| `twill.html` | Twill and the Tumbledown Town | Left thumb walks, drag to look, a button for each mitten, Paw buttons appear beside a creature |
| `australind.html` | Australind Adventures | Left thumb walks, drag to look, tap a creature to pat it, buttons for snacks and the ball |
| `australind-adventures/` | Australind Adventures: Around Town | Arrow pad and action buttons; a different game from `australind.html` |
| `race.html` | Coastline Circuit | Thumb steering wheel, Go, Brake, Power, optional Auto go, driver's seat or outside view |
| `duel.html` | Sword Trial | Swipe to swing, hold Block, dodge buttons, tap the menu board |
| `chop-shop.html` | Chop Shop | Tap a lane or swipe through the food |
| `touch.js` | Shared touch layer | On-screen controls, sound wake-up, page zoom and scroll blocking, automatic picture sharpness |

The five games from the headset set work in landscape and portrait, and a keyboard still works if one is attached. Characters, art and music are original.

## Running it

The pages need to be served from a web address; opening the files straight from the Files app won't load `touch.js`.
For a quick local look on a computer: `python3 -m http.server 8000` in this folder, then open `http://localhost:8000/`.
The mouse works as one finger.

On the iPad, Share > Add to Home Screen gives a full-screen icon without Safari's bars. A game keeps its progress separately
in Safari and in the Home Screen version.

## Australind Adventures: Around Town

`australind-adventures/index.html` was copied from [australind-adventures](https://github.com/anhoward87-arch/australind-adventures)
at commit 27fb3b1. The only change is a "Back to games" button in its activity phone. It is one file, doesn't use `touch.js`, and
has no headset version. Its earlier history stays in the old repository. Saved progress uses the `australind-estuary-sprites`,
`australind-outfit` and `australind-graphics` keys, which no other game here uses.

## Carrying a fix between the two repositories

This repository was started from the history of `quest-vr-games`, and each game keeps the same file name and the same game code,
headset code included. The iPad parts are `touch.js`, the block marked `iPad controls` near the end of each game, and small
edits marked `iPad` where the game reads input or places its menu. So git can move a fix either way.

From the headset games to here:

```
git remote add vr https://github.com/anhoward87-arch/quest-vr-games   # once
git fetch vr
git cherry-pick <commit>          # one fix
git merge vr/main                 # or everything new
```

From here to the headset games, do the same in a copy of `quest-vr-games`, with this repository as the remote. Pick only commits
that change game rules or art, not the touch controls. The code lines are long, so if both sides changed the same line git will
stop and ask which to keep. `index.html` and `README.md` differ on purpose, so keep this repository's copy of those two.
`docs/rendering.md` is about the headset and is kept only so merges stay simple.

## Differences from the headset versions

- Settings that only concern controllers or headset comfort are left out.
- Sword Trial: the practice dummy can be reached on screen, and the shield is held lower while blocking so you can see past it.

## Testing so far

Checked by playing each game through simulated fingers at iPad size in both orientations, with real WebGL drawing.
Not yet tried in Safari or on a real iPad.
