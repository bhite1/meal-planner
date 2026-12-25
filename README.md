# Meal Planner · Version 2.1

The existing four-week meal planner, upgraded with Firebase Authentication (Google sign-in), Cloud Firestore shared storage, and persistent offline caching.

**Live URL:** https://bhite1.github.io/meal-planner/

## Updating an existing version 2 installation

Version 2.1 adds Safeway product-search links and a **Copy remaining** option to the weekly Shop screen. There are no new API keys, Firebase permissions, storage fields or rules changes. Existing sign-in, household plans, checkmarks and offline synchronization remain unchanged.

Download the version 2.1 ZIP to Files, upload it to the root of your existing GitHub Codespace, and run the commands below. Back up any uncommitted edits first.

```bash
git status
unzip -o meal-planner-v2.1.zip app.js styles.css index.html sw.js README.md
rm meal-planner-v2.1.zip
git add app.js styles.css index.html sw.js README.md
git commit -m "Version 2.1: Safeway shopping links"
git push origin main
```

Wait for the GitHub Pages deployment, then reopen or reload the planner online. Close and reopen an installed home-screen app if the previous version remains cached. Do not clear website data or reset Firestore.

### Shop with Safeway

- In **Shop**, select the week and tap **Safeway** beside an unchecked grocery. It opens a standard public product-search URL in a separate tab (or the Safeway app if your device handles that URL).
- Choose the right product and package size, add it to your Safeway cart, then return to the planner and check it off. A checked item has no active Safeway link until it is unchecked.
- **Copy remaining** copies only unchecked ingredients and quantities. **Copy all** preserves the prior full-list copy behavior.
- You complete delivery ordering, product substitutions, payment and checkout through Safeway. This is not an automatic cart, inventory or price sync.
- The links use the ingredient name only, with clearer shopping terms for some default ingredients. They also work for imported plans. A search is not an assurance that a product is dairy-free; review product labels. Searches require internet access, while planner checklists retain their existing offline behavior.
- No Safeway passwords, cookies, tokens, household identifiers or API credentials are sent by the planner. Only the selected search term is in the URL opened on your tap.

The setup instructions below are retained for a fresh version 2 installation; skip them if your existing Firebase-enabled planner is already working.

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
