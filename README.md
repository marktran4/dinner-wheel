# Nomi 🍜

*Nom nom nom.* A tiny web app for Mark + Jenny: keep one shared list of the
dinners you cook, with recipes where you have them, and plan up to four for the
week. A combined shopping list builds itself from what's
planned, so the week is visible before the shop.

**Live app:** https://marktran4.github.io/dinner-wheel/

> The repo, the URL, the Firebase project and the saved data all still use the
> old `dinner-wheel` / `mealwheel` names. Renaming any of them would break the
> bookmark on your phones or orphan the data, so only what you see changed.

## Put it on your phone

1. Open the link above in Safari.
2. Share button → **Add to Home Screen**.
3. Open it from the home screen icon — it runs full-screen like a normal app.

## How to play

- **Meals tab** — every dinner you know, once. **Add meal** needs only a name; a
  recipe link and ingredients are optional and can come later. Tap a meal to edit
  it, choose its picture or delete it. The book icon opens its recipe. Links from
  RecipeTin Eats, Hot Thai Kitchen, Maangchi, My Korean Kitchen, Vicky Pham, Viet
  World Kitchen and Helen's Recipes are recognised, and you can filter by source.
- **Plan tab** — fill a slot from your meals and the next
  one appears, up to four dinners. Cook them in whatever order suits; hit
  **Cooked it** when one's done. A meal with a recipe shows its source as a
  link that opens the recipe in one tap.
- **Plan our week** — drafts dinners for the empty slots. Swap or leave out any
  of them, then add them; nothing saves until you do. It skips anything from
  the last three weeks. If only recent meals are left, it picks the one you had longest
  ago. Type what's on special ("pork, salmon") and meals with those words in
  their name or ingredients come first. At the weekend it plans next week by
  default, which clears this week's dinners off the plan.
- **Swap** on a dinner suggests another in its place; ✕ takes it off the plan.
- **Shop tab** — ingredients from the planned meals, then extras. Ticked items
  drop to the end once you stop ticking. A planned meal with no ingredients saved
  offers **Add ingredients**. The list works offline and syncs when you reconnect.
- Deleting, clearing and swapping happen straight away, with **Undo** for a few
  seconds. Undo never overwrites a change made since on the other phone.
- If you both edit the same meal, only the fields each of you changed are saved,
  and ingredient changes from both phones are combined.
- Weeks roll over automatically every Monday. Meals still on the plan are
  remembered as eaten, ticked or not, so swap out anything you didn't have.
- Planning a meal again clears its old shopping ticks.
- When sync is slow or offline, the last saved plan remains visible, but editing
  the plan and meals waits for the shared database. This prevents an old phone cache from replacing
  a newer plan when the connection returns.
- New meal slots record when they were planned. If an older slot has no planning
  time, automatic rollover keeps it; use **Start next week** when ready to clear
  that older plan. The button checks for changes from the other phone first.

## Turning on shared sync (one-time, ~10 minutes)

Out of the box each phone keeps its own data ("single-phone mode" banner shows).
To sync between phones it uses Firebase's free tier:

1. Go to https://console.firebase.google.com → **Add project** → name it
   `dinner-wheel`, turn off Analytics, create.
2. In the project: **Build → Realtime Database → Create database**. Pick
   Singapore (`asia-southeast1`). Start in **locked mode**.
3. In the database **Rules** tab, replace the rules with this and publish:

   ```json
   {
     "rules": {
       "mealwheel": {
         "$house": {
           ".read": true,
           ".write": true
         }
       }
     }
   }
   ```

4. Project settings (gear icon) → **Your apps** → add a **Web app** (`</>`),
   name it anything, skip hosting. Copy the `firebaseConfig` object it shows.
5. Paste that object into `firebase-config.js` in this repo (replace `null`),
   and add the `databaseURL` field from the Realtime Database page if it isn't
   already in the config. (Or just paste the config to Claude and it'll do it.)
6. Open the app with a kitchen code in the link, e.g.
   `https://marktran4.github.io/dinner-wheel/#k=YOUR-RANDOM-CODE`
   (any random string, 8+ letters/numbers/dashes). Send Jenny the same link.
   The code keeps your data on its own private path — anyone without the link
   can't find it.

Notes:
- The Firebase web config is public by design; committing it here is fine.
- Data is meal names only. The kitchen code stays out of the repo (it lives in
  the link/on the phones).
- If phones were used in single-phone mode first: the first phone to connect
  seeds the shared database with everything it has; phones joining later keep
  the shared data plus their own meal ideas (idea banks are merged).

## Dev notes

- One static page: `index.html` (all CSS/JS inline), `sw.js` offline shell,
  `manifest.webmanifest` + icons for the home-screen install.
- In the data a meal is an `ideas` entry, plus a `recipes` entry (`recipeId`) once
  it has a link, ingredients or notes. `ings` is kept on both; the shopping list
  reads the idea. The two were separate tabs before v19.
- Shopping changes go through an outbox (`dw-outbox` in localStorage) until the
  server confirms them. Plan and meal edits never queue.
- Ideas saved before v18 still carry an `effort` value; nothing reads it now.
- Colour roles: `--action` red is the one main button on a screen, `--basil` green
  means done, everything else is quiet. Emoji are for food only.
- No build step, no framework, no server. Firebase Realtime Database (compat
  CDN) is loaded only when `firebase-config.js` has a config.
- Icons are drawn in `tools/icon.svg`; `node tools/make-icons.mjs` renders
  the two PNGs the manifest asks for.
- Source of truth lives in `~/side-projects/meal-wheel/`;
  this repo is the deploy target for GitHub Pages.
- `history/<monday>/<ideaId> = { at, cooked }` is written when a week is cleared
  and kept for 26 weeks. Shopping ticks are keyed by idea and ingredient text.
- Run the deterministic regressions with `node --test tests/*.test.mjs`
  from the source repo. They use an in-memory Firebase stand-in and do not
  connect to the household database.
