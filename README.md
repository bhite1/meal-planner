# Meal Planner · Version 2.2 (Phase 1)

The existing four-week meal planner, upgraded with Firebase Authentication (Google sign-in), Cloud Firestore shared storage, and persistent offline caching.

**Live URL:** https://bhite1.github.io/meal-planner/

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
