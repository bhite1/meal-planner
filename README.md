# Meal Planner · Version 2.7 (Phase 6)

Shared meal planning with independent private profiles, nutrition, fitness, progress and backup/recovery.

**Live URL:** https://bhite1.github.io/meal-planner/

## Version 2.7 — Phase 6: backup and recovery

### Upgrade from the working v2.6 installation

**Keep the existing Phase 4 Firestore rules. No rule change, migration or new collection is required.**

1. Upload **meal-planner-v2.7-phase6.zip** to the existing GitHub Codespace repository root. Back up uncommitted changes first. Do not upload downloaded private or shared backup JSON files, source templates or the rules file to the public repository.
2. Run:

```bash
git status
unzip -o meal-planner-v2.7-phase6.zip
rm meal-planner-v2.7-phase6.zip
git add app.js firebase-sync.js index.html styles.css sw.js README.md
git commit -m "Version 2.7: safe backup and recovery"
git push origin main
```

3. Wait for GitHub Pages to deploy and reopen the PWA online on both devices. Existing data stays in place; installing this update does not perform a restore or reset.
4. Tap the Settings gear → **Backup & recovery**. Export a shared backup once and a full private backup under each account.

### Full private backup

- Export the signed-in account's full saved history, not just the date range currently displayed: profile, private preferences, nutrition references, nutrition entries and day statuses, fitness records (including strength, measurements and weekly reviews).
- Explicit one-time reads from the server, not cached date-window results. Nutrition day revisions are checked both before and after reading entries; if the diary changes during the export, it asks you to retry. Other collections are read separately, so avoid editing on another device while exporting. The backup file is not a globally atomic Firestore snapshot.
- Each JSON file contains its original Google UID, format version, export timestamp, canonical fitness units and data fields. Canonical units are the same as in Firestore (kg, cm, km, liters). No Firebase authentication tokens, credentials, or other user's records are included. JSON is unencrypted; store it securely on a trusted device. Do not commit files to GitHub. Backups are manual, not uploaded automatically or sent to another service.
- **Choose private backup to restore** opens and validates the original-account file, then shows record counts and a preview. Select any groups and an optional inclusive start/end date for nutrition and fitness history. Existing preferences/profile/reference documents are preserved as whole documents; absent ones can be restored. Empty selected groups do nothing.
- Restoration is non-destructive: records are addressed by original document ID. Missing records are created; identical ones are skipped; conflicting current records are retained and reported. It does not delete records or overwrite current data. Re-creating the same real-world event with a different record ID constitutes a separate record; the app does not guess whether two different IDs are duplicates.
- Nutrition restores use the existing day revision logic. An entirely new backed-up day with all its records restored in a single transaction can retain its completed status. Adding food to an existing day makes it incomplete for review; existing conflicting daily statuses are kept when no food is added. Very large days restored in multiple transaction groups are left incomplete. The backup's original revision number is not reused for new writes.
- Independent transaction groups (up to 100 ordinary records per group) make large restores resumable. If interrupted, completed groups remain, and retrying the same file will skip existing records rather than duplicate them. The displayed counts distinguish additions, identical records, conflicts and reopened days. These are document counts, not always an exact sum of preview rows because day-status updates are reported separately. No bulk destructive reset is offered. To replace a conflicting value intentionally, review and edit it in the original tab.
- On-demand export or restore requires connectivity and synchronized local changes. Routine date-bounded listeners are unchanged. The app keeps only a memory-only preview, clears it on account switch/sign-out, and blocks other local operations while recovery is active. The current application file limit is 50 MiB / 100,000 combined history records. Full-history operations make Firestore reads/writes and can take time; they count toward your existing Firebase quota.

### Shared backup with portions

- Export the active server-confirmed meal plan, start date, shared shopping/cooking checks and saved planned-portion documents from both members. No private preferences, profile, actual intake or fitness logs are included.
- Shared backup format v3 remains separate from private backup and Progress report exports. Existing raw meal-plan JSON, v1 and v2 shared backups can still be imported. Older backups did not store portions, so those imports reset the new rotation to the original one-portion defaults as before. The legacy cached plan/check backup remains available when offline or waiting for sync; it can be stale and does not include portions.
- **Import meal plan or shared backup:** after explicit confirmation, a v3 backup creates a new shared rotation and restores the plan, date, checks and the signed-in person's portions. Existing rotation progress is replaced; private histories are unchanged. The plan/checks and first (up to 200) owner portions are seeded atomically; exceptionally large portion sets continue in bounded transactions. Review the reported result before beginning to shop or cook.
- **Restore my portions only:** after one member restores the shared rotation, the other signs in, selects this action, and chooses the same v3 backup. It verifies the active plan and start date match, restores that account's missing selections and preserves existing selections. It does not recreate the shared rotation. It cannot overwrite another member's portion document. The initial restorer can also use this action to resume a partially completed portion restore. If the connection fails during full restore, first check the active rotation before retrying; do not run the full plan import a second time if the shared plan was already restored.
- A backup can represent different moments across plan/check/portion reads. It checks that the plan rotation and content did not change during the read; avoid edits during export for a consistent household backup. There are no automated scheduled backups or new paid services. Exports are client downloads.

### Security and validation

No Firestore Rules changes were made. The existing verified Google allowlist and UID-owned paths remain authoritative. Both household members can read shared planned portions, but only the matching UID can create/update its portion documents. This applies even during shared restore: no administrative or cross-account exception is introduced. Private recovery transactions are always scoped to the signed-in user's own existing documents; they reject a different UID's backup at the application layer. File UID binding prevents accidental cross-account import, not cryptographic authenticity; do not restore untrusted files.

### Post-deployment verification (safe order)

1. Check shared plan, portions, shopping/cooking checks, nutrition, fitness, profile and Progress under both accounts.
2. Export the shared backup and each user's full private backup. Confirm the shared file has only shared contents and each private file contains only the signed-in account's records including older dates. Keep backups private. Do not reset anything just to test.
3. Reopen your own private backup, select a small date range and a record group that already exists, and restore it. Expect identical records skipped, no duplicate records, and conflicts retained. Verify a different account's private file cannot be loaded for restore. Check offline controls and progress messages.
4. Only if an actual recovery is wanted: export the current shared backup first. Restore the desired shared v3 backup once, then sign in as the other user and use Restore my portions only. Verify the plan/checks and both members' portions; do not restore the full plan twice.
5. In Firebase Rules Playground or Emulator, use nonproduction test payloads to verify: an allowlisted verified Google member may get/list only their own `nutritionEntries`, `nutritionDays`, `fitnessRecords`, and get own `personal/profile`, `personal/nutritionGoals`, preferences; cross-UID, non-allowlisted, unauthenticated and non-Google access is denied; valid same-UID record writes pass and malformed writes fail. Both authorized members can read portions; only the owner can write a portion document, even in a new rotation. Existing shared-plan/checklist permissions remain unchanged.

Local Node UI regression and simulated Firebase tests pass, including full-history export, server-read failure, old backup imports, selective restores, duplicate IDs, conflict preservation, nutrition completion status and revision checks, interrupted and large restores, cached fallback, owner-only portion recovery and account-switch behavior. A real browser and Firestore Rules Emulator were unavailable in this workspace. The simulator is not proof of deployed security rule execution; verify using the Firebase console and your own accounts after deployment.

## Historical Phase 5 installation notes (already deployed)

## Version 2.6 — Phase 5: private progress review

### Upgrade from the working v2.5 installation

**No Firestore Rules update is needed.** Keep the working Phase 4 Rules. The dashboard reads the existing authenticated user's records; it creates no new collection or document, and does not write aggregated health data.

1. Upload **meal-planner-v2.6-phase5.zip** to the root of the existing GitHub Codespace repository. Back up any uncommitted changes first.
2. Run:

```bash
git status
unzip -o meal-planner-v2.6-phase5.zip
rm meal-planner-v2.6-phase5.zip
git add app.js index.html styles.css sw.js README.md
git commit -m "Version 2.6: private progress dashboard"
git push origin main
```

3. Wait for GitHub Pages to finish deploying and reopen the PWA online. Both users should reload their installed app. No reset, plan import, or data migration is required.
4. Open the new **Progress** tab. Today's meals, shared Plan, Shop, Cook, Recipes, Nutrition, Fitness, Profile, and Settings continue to use their existing storage.

### Progress dashboard

- **Week / Month:** Monday–Sunday weeks and calendar months, with previous/next controls, a date picker and a current-period shortcut. Current periods count only dates through today. The report can be reviewed independently of the current shared meal rotation.
- **Nutrition:** complete versus logged day count; calorie, protein, carbohydrate and fat averages for complete diaries with known values for each respective nutrient. The same daily-total override behavior applies. Current personal nutrition references are displayed only if already saved, not assumed historical targets or limits.
- **Activity & recovery:** actual gym-session and strength days, gym/cardio minutes, average steps, sleep and water; optional saved personal fitness goals and weekly planned gym days are shown for context. Missing numbers are excluded, not treated as zero.
- **Weight & measurements:** latest and average weight, signed first-to-last weight and waist changes, and latest recorded circumference measurements and changes within the selected period. A change requires at least two measurements. No weight-loss forecasts, automatic dietary prescriptions, health scores or inferred body-composition changes.
- **Trends:** choose weight, waist, calories, protein, carbs, fat, gym/cardio minutes, steps, sleep, water or heaviest recorded actual set load by exercise. Missing observations leave gaps; actual zeros are visible. Body-measurement and exercise-load dot plots label their observed-range axes. Nutrition and activity bar charts use a zero-based scale. Each chart has a data-values disclosure. Strength charts only use loads from completed sets with positive recorded repetitions; compare like exercises/equipment and rep ranges. Existing Profile unit preferences apply.
- **Weekly check-ins:** review previously saved notes in the combined dashboard, and open the original Fitness weekly review to edit or create a check-in.
- **Daily history:** adjacent buttons for Nutrition and Fitness jump directly to the respective private log on that date. Existing unfinished forms are preserved unless the user explicitly accepts discarding one when changing the relevant date/view.
- **Private period exports:** CSV contains daily summaries, nutrition completion flags, activity status, gym/cardio minutes, steps, sleep, water, weight/waist in the displayed units, and counts/indicators for exercise and measurement records. JSON contains the actual saved records, day completion statuses and notes in storage units, limited to the selected dates through today. Exact full-intake and exercise details remain in JSON. These are local downloads, not shared backups or full-history exports, and cannot be imported as meal plans. Both sources must be server-confirmed online, with no pending private save, before export. Protect downloaded personal files.

### Reuse of existing privacy and sync

The dashboard uses the same two nutrition queries and single fitness query that the original tabs already use, along with the previously loaded private references and profile. It does not add concurrent duplicate listeners, requests for unbounded historical ranges, external chart services, paid dependencies, Firestore paths or rules. Moving between views on the same watched date range reuses the existing listeners. Changing to another month/week window replaces the bounded queries as before.

Each source is shown only after confirmation for the exact requested query window; a slow or unavailable nutrition query does not hide already confirmed fitness results, and vice versa. Last confirmed current-window data is marked as such offline, with export disabled. New ranges require server confirmation and may take a moment. The dashboard's date and metric selections are cleared on account changes or sign-out. No personal information is added to shared exports or meals, and the local trusted-device cache behavior remains unchanged.

### Post-deployment checks

- Confirm both users retain their existing meal rotation, portions, grocery/cooking checks, nutrition logs, fitness records and profile.
- Open Progress under each account and compare its Week / Month totals to the matching Nutrition and Fitness views. Check complete days, partial logs, missing values, zeros, date navigation, optional references, units and weekly notes.
- Select trend metrics and exercise, open day shortcuts, and test downloading a private CSV/JSON for a known date range. Verify an export contains only the active account's selected-period records. Keep those downloaded files private.
- Verify account switching, read-only last-confirmed offline reports, new-range loading, and retry of one unavailable source. Shared checkmarks still synchronize offline.

All local UI regression suites, the Phase 5 dashboard test, and simulated Firebase tests passed. Real browser rendering and production Firebase were unavailable in this workspace, so validate the deployed PWA on your devices.

## Historical Phase 4 installation notes (already deployed)

## Version 2.5 — Phase 4: private personal fitness journal

### Upgrade from the working v2.4 installation

1. Keep a private backup of the active Firestore rules. In the existing Firebase Console project, publish the complete separately supplied **firestore-phase4.rules.txt**. It preserves the previous permissions and adds only one validated UID-owned fitness collection.
2. Upload **meal-planner-v2.5-phase4.zip** to the root of the existing GitHub Codespace repository. Do not upload the rules file or the source fitness documents to the public repository. Back up any uncommitted changes.
3. Run:

```bash
git status
unzip -o meal-planner-v2.5-phase4.zip
rm meal-planner-v2.5-phase4.zip
git add app.js firebase-sync.js index.html styles.css sw.js README.md
git commit -m "Version 2.5: private fitness tracker"
git push origin main
```

4. Wait for GitHub Pages to deploy and reload the PWA online on both users' devices. Do not reinitialize the household, clear cached data, or import a meal plan.
5. Open the new **Fitness** tab. Existing plans, portions, recipes, Safeway links, checklists, profile preferences and nutrition records retain their original storage and functionality.

### Fitness tracker

- **Day:** log actual activity status, planned session, gym and cardio minutes, cardio type/details and distance, steps, sleep, water, optional body weight, recovery/symptoms and notes. All fields are optional.
- **Strength log:** add a record for an exercise, workout, and up to three actual sets of load and repetitions, with optional notes. More sets can be recorded in additional exercise entries. Edit or delete records. At least one set of positive repetitions is required. Blank load is unknown; zero can indicate bodyweight.
- **Measurements:** one optional record per date for waist, chest, left/right arms and thighs, photo-saved indicator and notes. Photos themselves are NOT uploaded.
- **Week and Month:** date-bounded summaries of actual gym-session days, gym/cardio minutes, recorded steps, sleep and weight averages, signed weight change between the first and last recorded weigh-ins in the selected period, strength counts, and expandable per-exercise and measurement history. Missing values stay missing; zero is counted only when explicitly recorded. Weight change is not a proxy for muscle gain.
- **Weekly check-in:** Monday–Sunday, matching Nutrition. Record optional planned gym days, wins, recovery and next-week adjustments. The nutrition diary's existing period summaries remain separate and unchanged.
- **Template:** either user can choose the starter fitness template in their personal Profile. This exposes optional Upper A/B and Lower A/B session/exercise suggestions, not scheduled or prescribed workouts. Custom exercises remain available. No starting weight, targets, injuries, dates, logs or personal notes from the source templates are preloaded or copied to either user.
- **Units:** Fitness uses the saved profile's US or metric preference (kg/cm/km/L are the canonical stored units). Open editors keep their original units even if the profile is subsequently changed; existing entries are displayed in the current preference without reinterpreting stored data. Water remains liters. If the private profile is unavailable, the default display is US units.

### Privacy and sync

Fitness records live under `households/meal-planner/members/{uid}/fitnessRecords/{recordId}`. Each record has an independent date, kind and server timestamp. The one-per-date activity, measurement and weekly-review documents use stable date IDs; exercise entries use unique IDs. Weekly reviews are keyed by the Monday of the selected week. The rules require the verified allowlisted Google account and matching UID for all reads, lists and mutations, exact type-specific fields, bounded strings/numbers, and server timestamps. The client validates calendar dates, input fields, units and record identity. Existing rules are unchanged.

Fitness loads lazily with one date-bounded listener (the selected calendar month plus its selected week). As with Nutrition, new ranges and auth sessions wait for server confirmation, even if the range is empty; first sync may take time. The last confirmed range can be viewed offline, but editing requires an online transaction. Concurrent changes to the same record reject stale edits; independent records remain independent. Missing Phase 4 rules produce an isolated Fitness error and do not deny the existing app. Sign-out clears private fitness records/drafts from UI memory. Trusted-device browser persistence can retain private fitness data on disk; use personal trusted devices.

No records are tied to a shared meal rotation, and fitness history is not included in shared plan backups or affected by plan imports. The original spreadsheet and nutrition document are not used at runtime. The phone navigation becomes two rows to preserve usable tap targets with the new tab.

### Post-deployment checks

- Both users: confirm existing plans, shopping/cooking checks, portions, nutrition history, and profiles remain present.
- Log different activity values, exercise sets and measurement records under each account. Sign out and switch accounts; only the signed-in user's records should appear.
- Save a weekly check-in. Verify Week and Month summaries, date changes, edits, deletes, optional template selection and unit changes.
- Verify offline read-only behavior and existing queued checklist sync. Confirm fitness and nutrition histories survive a new meal rotation.
- In Firebase Rules Playground / Emulator, verify valid owner reads and writes are allowed and unauthenticated, non-allowlisted and cross-UID reads/writes/lists/deletes are denied. Verify malformed fitness rows are rejected. Check existing permissions as before.

Local Node UI regression and simulated Firebase checks pass, including two-account privacy, delayed/cache-only reads, missing versus zero data, transaction conflicts, rules-error fallback and rotation isolation. These tests do not execute production Firestore Rules. A real browser and Firestore emulator were unavailable here; production verification is still required after deployment.

## Historical Phase 3 installation notes (already deployed)

## Version 2.4 — Phase 3: private personal nutrition tracking

### Upgrade from a working v2.3 installation

1. In the existing Firebase Console project, keep a private copy of the currently working rules. Open Firestore Database → Rules, replace them with the separately supplied **firestore-phase3.rules.txt**, and publish. It preserves the Phase 1 and Phase 2 permissions and adds three explicitly UID-owned nutrition paths.
2. Upload **meal-planner-v2.4-phase3.zip** to your existing GitHub Codespace repository root. Do not upload the private rules file or fitness/nutrition source templates to GitHub.
3. First back up any uncommitted changes, then run:

```bash
git status
unzip -o meal-planner-v2.4-phase3.zip
rm meal-planner-v2.4-phase3.zip
git add app.js firebase-sync.js index.html styles.css sw.js README.md PLAN-FORMAT.md
git commit -m "Version 2.4: private nutrition diary"
git push origin main
```

4. Wait for GitHub Pages to deploy and reopen the PWA online. Both users should upgrade their devices. Do not reset Firestore or the shared rotation, import a plan, or clear website data.
5. Tap **Nutrition** in the navigation to open the signed-in person's diary. The existing plan, portions, shopping and cooking checkmarks, profiles, preferences and recipes are unchanged.

### New features

- **Day:** a personal food diary for any past date or today. The date is independent of the shared rotation. The Today meal screen also has a shortcut to the diary for its selected date (when not in the future).
- **Log meal:** select the amount actually eaten for any planned meal and record the current recipe's estimated nutrition. Default amount is your individual planned portion (one original portion if you were not joining). The saved entry is a snapshot; later recipe or portion updates will not change it. One entry per date and planned meal slot prevents accidental duplicate logging, even if the rotation changes. If you had more of the same food, edit the entry or add an extra manual food entry.
- **Add food:** log any breakfast, lunch, dinner, snack or other food with amount, calories, protein, carbs, fat and optional notes. Enter values for the amount actually eaten. Blank means unknown; explicitly entered zero is valid. Edit or delete a saved entry in the diary. Recipe estimates are inherited from Phase 2, not label-verified.
- **Enter daily total:** for users who record whole-day totals elsewhere, enter a single daily calorie/macro total and optional notes. The total overrides itemized entries so they are never double counted. Existing itemized records are retained but excluded until the daily-total entry is deleted.
- **Mark day complete:** a deliberate check-in when you have finished logging. Adding, editing, or deleting a food reopens the day. No meals are automatically logged when planned or cooked.
- **Week / Month:** the selected calendar week (Monday–Sunday) and month show days logged, complete days, averages and individual daily history. Only explicitly complete days with full data for that nutrient enter that nutrient's average. Missing data is never silently converted to zero. A subtotal with an asterisk means that at least one food has unknown nutrition.
- **Optional nutrition references:** choose your own previously established or professionally recommended reference values for calories, protein, carbs and fat, or leave them blank. No values or personal goals from either user's fitness template are automatically assigned. These references are display-only, not dietary prescriptions or limits, and are separate from the existing planned-calorie display preference.

### Storage and privacy

Actual nutrition intake, including notes and references, is private to the authenticated UID. Both verified Google household members can continue to read the shared portions for shopping logistics but cannot read or edit one another's actual intake. Phase 3 adds:

- `households/meal-planner/members/{uid}/nutritionEntries/{entryId}` — food records, each with the date, source, recorded name/amount, snapshot nutrients and notes; planned entry IDs are date + meal slot, manual IDs include a UUID, daily-total ID is date + total. Strict schema, nullable numbers, bounded strings, server timestamp.
- `households/meal-planner/members/{uid}/nutritionDays/{date}` — explicitly completed status and revision, independent of the plan.
- `households/meal-planner/members/{uid}/personal/nutritionGoals` — optional private positive reference values or null.

The tracker uses date-bounded queries (selected calendar month plus its selected week) and requires server confirmation of both entry and day-status queries before showing a newly opened date range. Edits use online-only transactions, rejecting stale same-entry edits and conflicting completion status and preventing duplicate planned entries. Different food entries are separate documents; a successful entry edit atomically reopens its day. When connectivity drops, previously server-confirmed data in the current range remains read-only. A new range or account session requires online confirmation. The existing trusted-device Firestore cache can retain private data on disk, so use only personal trusted devices; sign out and clear website data on retirement or shared devices after existing offline checklist changes are synchronized. Sign-out clears the diary from the application UI and memory. Phase 3 permissions are isolated: if the new rules are not yet published, Nutrition displays a retryable error but the existing shared planner remains usable.

Meal plan replacements, new rotations, shared JSON imports/exports and resetting shopping/cooking checkmarks do not modify private nutrition history. Actual nutrition records are not included in the shared backup. No spreadsheets or personal template files are runtime sources. These records are the foundation for future progress views.

### Post-deployment checks

- Open each Google account and confirm its existing profile, plan, portions, shopping list and checkmarks.
- Log different actual amounts of the same planned meal for both accounts; verify each sees only their own diary and the combined planned grocery quantities do not change.
- Add a manual food with unknown macros and a real zero; confirm missing values are not interpreted as zero. Log a meal twice and confirm only one plan entry exists. Edit and delete entries; mark a day complete, then verify an edit makes it partial again.
- Add a daily-total record on a test date with itemized foods, confirm no double counting, and delete the total to reveal the previous itemized values.
- Verify Day, Week and Month summaries and switch accounts in the same browser. After starting a new meal rotation, the old dates should still show their original private log snapshots. Verify read-only nutrition offline and existing offline grocery sync.
- In Firestore Rules Playground or Emulator, verify unauthenticated and cross-UID reads, lists, writes and deletes of nutrition data are denied, while the owner can perform valid operations and malformed entries are denied. The existing private profiles/portions rules must still behave as before.

Local regression and simulated Firebase tests pass; browser rendering and production rule execution must be verified after deployment.

## Historical Phase 2 installation notes (already deployed)

## Version 2.3 — Phase 2: shared recipe nutrition and individual planned portions

### Upgrade a working v2.2 (Phase 1) installation

1. Keep a private backup of the active Firebase rules. In the existing Firebase Console project, open Firestore Database → Rules and publish the separately supplied **firestore-phase2.rules.txt**. It preserves every Phase 1 and legacy permission and adds only the rotation-scoped shared planned-portions collection.
2. Upload **meal-planner-v2.3-phase2.zip** to the root of the existing GitHub Codespace. Do not upload the private rules file, fitness spreadsheet or nutrition document to the public repo. Back up any uncommitted changes.
3. Run:

```bash
git status
unzip -o meal-planner-v2.3-phase2.zip
rm meal-planner-v2.3-phase2.zip
git add app.js firebase-sync.js index.html styles.css sw.js README.md PLAN-FORMAT.md
git commit -m "Version 2.3: recipe nutrition and personal planned portions"
git push origin main
```

4. Wait for GitHub Pages to finish deploying. Open or reload the PWA online; close and reopen the installed app if necessary. Do not clear website data, reinitialize the household or start a new rotation. No plan import is needed. Both accounts should upgrade before using portion editing, since older clients do not understand adjusted quantities.

### New functionality

- **Today:** each signed-in user selects their own planned amount for breakfast, lunch, dinner or each snack (0–4 original recipe portions in quarter-portion increments). Zero means not joining that meal; it is not a nutrition recommendation. The other household member's planned amount and total are visible so you can plan one combined meal. No change is recorded as actual intake.
- **Today / Plan:** individual planned calorie and macro estimates update automatically; the weekly view shows the signed-in user's planned calorie average. The existing personal display target and original recipe calorie estimates are unchanged.
- **Recipes:** per-portion calories, protein, carbohydrates and fat; scaled recipe totals and ingredients in the recipe dialog. Temporary recipe scaling still does not change shopping.
- **Cook:** scheduled batches scale to the combined planned portions, including meals eaten as leftovers on a later date. Opening a cooking batch starts the recipe dialog at its calculated size. If a batch was already prepared, review the portions and available leftovers before changing shopping or cooking; checkmarks are intentionally not changed.
- **Shop:** calculated from the scaled batches on their cook dates and the combined breakfast/snack portions on the selected week. Safeway search links, copying, hiding and checking groceries work as before. Review checked quantities after changes, since a checkmark does not indicate a fixed quantity purchased.
- **Profile:** Phase 1 profiles and legacy preferences work unchanged. No profiles or personal fitness goals are shared by this feature.

### How quantities are calculated

Every existing meal defaults to one original recipe portion per person, preserving the previous grocery quantities and original daily calories. Main meals use the plan's original first-in-first-out batch allocation, including batches that span weeks. Adjusted demand scales each original cooking batch; intentionally unused stock in an imported plan is retained. If a default meal was supplied by more than one batch, adjusted demand is shared proportionally across the original allocations. No changes are made to the underlying recipe amounts or cook schedule. Fractional batches can be inconvenient to prepare: use the displayed ingredient amounts as estimates, review practical package sizes and adjust manually where appropriate.

### Nutrition estimates

The existing public ingredient catalog contains 72 generic ingredient types. The app supplies rough protein, carbohydrate and fat estimates for known ingredient IDs only when the ingredient name, measurement unit and existing calorie value also match. All existing 35 recipes have estimates. The amounts are manually approximated from typical food composition, not a verified extraction of individual USDA records or specific brand labels. The original calorie estimates are retained exactly; macro energy may not reconcile exactly with them. Verify product-specific values against labels, or use [USDA FoodData Central](https://fdc.nal.usda.gov/food-search/) to find matching food and units and [FDA serving-size guidance](https://www.fda.gov/food/nutrition-facts-label/serving-size-nutrition-facts-label). For new ingredients, supply all three per-unit macro fields in a plan import; if a recipe has an ingredient without macro values, the macro totals show unavailable rather than making up a zero. See PLAN-FORMAT.md.

### Storage, privacy, and backward compatibility

- Individual planned portions are intentionally shared household meal logistics, not private nutrition records. The path is `households/meal-planner/rotations/{rotationId}/portions/{uid}_{mealKey}`; both allowlisted verified Google users can read them and only the current authenticated UID can create/update its own portion document. One document per meal and UID avoids overwrites from another user or meal.
- Phase 1 personal profiles and earlier preferences remain UID-private. No food intake or health logs are added. The original household plan and week documents use their existing schemas unchanged.
- The portion listener is isolated from the original household listeners. If rules are not updated, it reports an error and displays original quantities; the existing planner remains usable. When offline, cached portion quantities are labeled and may be stale or incomplete; queued changes synchronize when connected. Changes to different meals/members merge as separate documents.
- Portions belong to the current rotation. Starting a new rotation or importing a plan/backup resets them to one per person and old writes cannot affect the new rotation. The existing shared backup still exports the plan, start date, shopping and cooked checkmarks; it does not restore individual portion records. The private profile remains unchanged.
- The service worker cache version is updated. The public bundle does not include the allowlist, private rules, or personal template source files.

### Verify after deployment

With both Google accounts, check the existing rotation, checked groceries, cooking status and profiles are still present. On Today, have one account change a lunch to 1.5 portions; the other should see its own unchanged portion plus the combined 2.5 portions. For a leftovers day, verify Cook scales the earlier batch and Shop adds the correct ingredient amount to its cooking week. Verify a temporary recipe scale does not change grocery quantities. Reset the selections to one each and confirm all original amounts return. Compare an offline edit after reconnecting, check two different meals concurrently, and verify a new rotation is isolated. Review checked quantities after each change. In the Firebase Rules Playground or emulator, test owner-only writes, denial of malformed or unauthorized writes, correct shared reads and Phase 1 private-read restrictions. Local tests exercise app logic and simulated Firebase; live rules/browser verification must be performed after deployment.

## Historical Phase 1 installation notes (already deployed)

## Version 2.2 — Phase 1: personal profiles

This upgrade adds **Profile** to the existing navigation. Each verified Google account can save its own preferred name, measurement units, dietary preferences, personal fitness goals, and optional workout-template selection. An existing private calorie display target and the hide-checked preference remain unchanged. There is no automatic profile creation or import of anyone's personal information.

The spreadsheet and nutrition document are templates, not runtime data sources. Either account can independently choose the starter template; it is only a saved choice in this phase. Actual workout and nutrition logging will come in later phases. No source spreadsheet, document, allowlist or personal plan has been included in the public web bundle.

### Upgrade from v2.1 (existing working Firebase installation)

1. Open Firebase Console → your existing project → Firestore Database → Rules.
2. Keep a private backup of the current rules. Review the separately supplied **firestore-phase1.rules.txt**, then paste the entire file into Rules and publish. The update preserves the current shared plan, rotation, checklist and preference permissions; it adds exactly one UID-scoped profile path.
3. Upload the **meal-planner-v2.2-phase1.zip** to the existing GitHub Codespace repository root. Do not upload the private rules file or source templates to the public repo. Back up any uncommitted changes first.
4. Run these commands:

```bash
git status
unzip -o meal-planner-v2.2-phase1.zip
rm meal-planner-v2.2-phase1.zip
git add app.js firebase-sync.js index.html styles.css sw.js README.md
git commit -m "Version 2.2: private personal profiles"
git push origin main
```

5. Wait for GitHub Pages to deploy and reload the PWA online. If the old version appears, close and reopen the home-screen app. Do not reset the meal rotation, clear Firestore or delete cached site data.
6. On each account, tap **Profile**, confirm the Google account shown, and save personal preferences. The personal profile path is independent of meal rotation and survives replacing the shared plan.

### What stays unchanged

- The shared household/rotation Firestore schema (v2) and all existing data.
- Today, Plan, Shop (including Safeway links and copy remaining/all), Cook, Recipes, Settings, migration, import/export and per-item offline sync.
- Existing UID-owned preference fields (`dailyTarget`, `hideChecked`) and default plan, configuration and assets.
- The public static app remains build-free.

### Privacy and verification

- The profile lives at `households/meal-planner/members/{uid}/personal/profile`. Its fields have a bounded, explicit schema and server timestamp. Only the owner, authenticated through the existing verified Google allowlist, can get/create/update that exact document; listing, deletion and not-yet-implemented collections remain denied.
- Publishing the new rules before the new app is backward compatible. If profile rules have not been published, the profile shows an isolated error and the shared planner remains usable.
- A new auth session requires online server confirmation before showing personal-profile data. Edits use online transactions and reject concurrent profile changes rather than overwriting them. The trusted-device Firestore cache may still retain profile documents in browser storage: only use it on personal trusted devices. Sign-out hides application data, not the underlying device cache. For shared/retired devices, after synchronization sign out and clear the site's browser data.
- No data is copied to a shared plan, shared backups or another UID on saving profiles.

After publishing, test both Google accounts:

1. Verify the same existing meal rotation, grocery checks and cooked batches remain visible.
2. Save different names and units under each account and reload; verify independence.
3. Change a grocery/cooking check in one account and confirm it appears in the other. Change the existing personal display target and confirm it stays private.
4. Select the same generic starter template under both accounts, if desired. No workout logs or personal starting values will be created yet.
5. In a trusted browser, switch accounts and verify the other profile never appears. Test offline navigation and checklist sync as before; profile saving requires connectivity.
6. In Firebase's Rules Playground (or using a Firestore emulator), simulate unauthenticated, non-allowlisted, and cross-UID reads/writes to the personal profile path; expect denial. Verify owner read/write with all valid fields and the server timestamp, and reject extra fields and future log paths.

Local regression tests exercise the app's UI logic and mock Firebase flows; they do not replace a real rules-emulator or post-deployment two-account check.

## Previous feature: shopping links (v2.1)

### Shop with Safeway

- In **Shop**, select the week and tap **Safeway** beside an unchecked grocery. It opens a standard public product-search URL in a separate tab (or the Safeway app if your device handles that URL).
- Choose the right product and package size, add it to your Safeway cart, then return to the planner and check it off. A checked item has no active Safeway link until it is unchecked.
- **Copy remaining** copies only unchecked ingredients and quantities. **Copy all** preserves the prior full-list copy behavior.
- You complete delivery ordering, product substitutions, payment and checkout through Safeway. This is not an automatic cart, inventory or price sync.
- The links use the ingredient name only, with clearer shopping terms for some default ingredients. They also work for imported plans. A search is not an assurance that a product is dairy-free; review product labels. Searches require internet access, while planner checklists retain their existing offline behavior.
- No Safeway passwords, cookies, tokens, household identifiers or API credentials are sent by the planner. Only the selected search term is in the URL opened on your tap.

The setup instructions below are historical version 2 installation notes. Skip them if your existing Firebase-enabled planner is working; use the v2.2 upgrade instructions above.

## Before deploying

1. In the Firebase Console, select project `meal-planner-c98a1`.
2. Under **Authentication → Sign-in method**, enable Google and select a project support email. No Email/Password sign-in is needed.
3. Under **Authentication → Settings → Authorized domains**, verify `bhite1.github.io` is listed (hostname only, no scheme or path).
4. Verify **Firestore Database** exists in Standard edition, with database ID `(default)`.
5. Open **Firestore Database → Rules**. Replace the current rules with the separately supplied private rules file and select **Publish**. These rules are restricted to the two specific verified Google accounts. Do not include the private rules file in the public repository. If this project is used for anything other than this planner, review its existing rules before replacing them.

The public web configuration is already filled in. The public API key is not an administrative password; Firestore authorization depends on the server-side rules. Never put any service-account JSON, private API secrets, user emails or passwords in this repository.

## Upgrade GitHub Pages from an iPad

Download the version 2.1 ZIP to Files. Upload the ZIP (not the private rules file) into your existing Codespaces repository root. First make sure any modifications you want to keep are committed or backed up. Run:

```bash
git status
unzip -o meal-planner-v2.1.zip
rm meal-planner-v2.1.zip
git add .nojekyll app.js styles.css index.html sw.js README.md PLAN-FORMAT.md firebase-config.js firebase-sync.js meal-plan.json manifest.json icons
git commit -m "Version 2.1: shared Firebase storage and Safeway links"
git push origin main
```

The ZIP overwrites matching v1 application files. It does not change the existing browser's local-storage data. The archive has its files at the root; no npm install or build is needed.

GitHub Pages is already configured. Wait for the deployment in **Actions** (or **Settings → Pages**) to finish, then open the live URL in Safari. Reload online if you still see the old version; the v2 worker will replace the v1 worker and its static asset cache. Do not clear website data before migrating your v1 plan and shopping checkmarks.

## Initialize and migrate

Use the device/browser or installed home-screen app where you previously used v1:

1. Open the updated app online; acknowledge the trusted-device checkbox and select **Continue with Google**.
2. Sign in with one of the two authorized Google accounts.
3. If there is no household yet, choose **Use my previous plan and checkmarks** if offered. You can export the older local data as a backup first. Or choose **Start with the original plan** for a clean rotation.
4. Wait until the household is loaded and the header says **Synced**.
5. On the other device, open the same URL and sign in with the other authorized Google account. The household is already initialized; its plan and progress load automatically.

Initialization uses a transaction to prevent two first-time users from overwriting each other's plan. It transfers the active v1 plan, start date and current rotation's checkmarks. Earlier local rotations and other local data remain in the untouched v1 storage and can be exported under Settings. If another user initializes first, export any old v1 backup you need before deliberately importing it (which replaces the shared plan for both).

A fresh sign-in and first data load require internet access. The installed PWA and normal Safari may use different browser storage contexts; complete sign-in and migration in the context that actually contains your old data.

## Everyday use

- **Today:** selected day's meals, per-person estimates, your personal target and cooking status.
- **Plan:** switch weeks and days.
- **Shop:** check off groceries in real time, search Safeway for unchecked groceries, and copy the full or remaining list. Reset only after confirmation; it resets that week's shared checkmarks.
- **Cook:** recipes and batch completion checkboxes shared with the household.
- **Recipes:** searchable library; temporary ingredient scaling does not change the grocery plan.
- **Settings:** current account, shared start date, personal target, import/export, and sign out.

The household target remains 1,900–2,100 estimated calories per person per day. Your personal target can be adjusted between 1,900 and 2,100 and is private to your signed-in account. Hiding checked groceries is also an individual preference.

## Sync and offline operation

- Grocery checks and cooking checks are stored in separate fields so simultaneous updates to different items are merged rather than overwriting the whole week.
- If both users change the very same item, the last write accepted by Firestore wins.
- Plan replacements, date changes, and starting a new household require internet. They are transactions; a concurrent replacement is rejected so you can review the latest plan. Changing the date or importing a plan opens a fresh rotation and prevents late offline writes to the old rotation from affecting the new one.
- The app uses Firestore's multi-tab persistent IndexedDB cache. Firebase queues checkmarks and personal preferences offline, then sends them when reconnected. The service worker caches public shell and pinned SDK files, but never caches auth tokens or Firestore network responses.
- Use the app online at least once per device while signed in. Verify **Synced** before testing offline. Cached data can be lost if the browser evicts website storage. Do not clear it while edits are still queued. Sign-out is blocked while changes are pending.
- Firestore stores the last synchronized data in the cloud, but old rotations are not exposed as a restore UI. Export regular JSON backups before replacing plans. Sign-out hides shared data in the app; the offline Firestore database remains on your trusted device unless website data is cleared.

### Test on two devices

1. Both sign in and wait for **Synced**.
2. Check a grocery on one device. Confirm it appears on the other.
3. Check two different items simultaneously. Both should remain checked.
4. Turn off network access on one device, check an item, and reconnect. Confirm **Synced** and the change on the other device.
5. Mark a batch cooked, and adjust only your own target. The other user should see shared cooking status but not the personal target change.
6. If you test with an unrelated Google account, it may be able to authenticate with Google but must receive **Access restricted** and no household data.

## Troubleshooting

- **Unauthorized domain:** add exactly `bhite1.github.io` to the authorized domains.
- **Access restricted:** confirm both specified Google accounts are exact matches in the private rules, the rules were published to the correct project, and the database is `(default)`. Sign out and select the correct account.
- **Popup blocked / login window loops:** open the live URL directly in Safari (not a Codespaces preview or in-app browser). Allow popups for sign-in if needed. The app uses popup authentication rather than an unsupported third-party-storage-dependent redirect on GitHub Pages. If sign-in does not work in the installed home-screen app, use the Safari website temporarily. Some iOS versions isolate installed app sessions; a Safari login might not transfer to the installed app.
- **Connecting while offline:** sign in and load the household online first. If the cache was cleared or has not downloaded, the cloud cannot be read offline.
- **Still seeing v1:** wait for GitHub Actions, reopen the published URL online, and reload. Do not remove the PWA or clear its data before exporting/migrating v1 data.
- **Sync issue:** reconnect and wait; if it persists, check Firebase Rules and project quotas. Export a backup before destructive troubleshooting.

## Future meal plans

Export the meal plan JSON in Settings and ask ChatGPT to generate an updated plan using the same format. Import it online. Both users receive it automatically without any GitHub redeployment. Plain meal plan JSON and v1/v2 backups are accepted. Imported shared plans are limited to 700 KB UTF-8, below the Firestore document size limit.

The public bundle contains only the original default plan. Shared plans, checkmarks and personal preferences are stored in Firestore behind the private security rules.

## Implementation notes

- `firebase-config.js`: public Firebase configuration, populated for your project.
- `firebase-sync.js`: auth, snapshots, per-item merge writes, offline cache, initialization and replacement transactions.
- `app.js`: original planner views, migration, backup and shared state.
- `sw.js`: PWA shell and public Firebase SDK offline caching.
- `PLAN-FORMAT.md`: future meal plan JSON schema.

The application pins Firebase CDN modules to the version from your provided Firebase web setup snippet. On future releases, update the cache version in `sw.js` and the version parameters in `index.html` and `app.js` together.

For guidance:
- https://firebase.google.com/docs/auth/web/google-signin
- https://firebase.google.com/docs/auth/web/redirect-best-practices
- https://firebase.google.com/docs/firestore/manage-data/enable-offline
- https://firebase.google.com/docs/firestore/security/rules-conditions
- https://firebase.google.com/docs/firestore/manage-data/transactions
