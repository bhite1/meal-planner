# Meal Planner

A dependency-free web app for two people. It runs from GitHub Pages and can be installed on an iPhone or iPad home screen. It contains the entire original four-week menu, recalculated ingredient-based calorie estimates, four weekly grocery lists and 16 batch recipes.

## Deploy from an iPad / GitHub Codespaces

1. Download the ZIP to the iPad's Files app. Tap the ZIP to extract it.
2. Open your repository's Codespace in Safari. In the VS Code Explorer, make sure the repository root is selected. Open its context menu and choose **Upload…**. Choose the ZIP itself from Files (or upload all the extracted files, including the icons folder).
3. If you uploaded the ZIP, run these commands in the Codespaces terminal, from the repository root:

   ```bash
   unzip -o meal-planner.zip
   rm meal-planner.zip
   git add .
   git commit -m "Add meal planner"
   git push origin main
   ```

   The archive has files at its root, so do not create an extra nested directory. If you uploaded extracted files, omit the first two terminal commands. If your branch is named differently, replace `main` with its name.

4. In GitHub (outside Codespaces), go to the repository **Settings → Pages**. Choose **Deploy from a branch**, select **main** and **/ (root)**, then Save. Wait for the Pages deployment to succeed. The Pages settings will show the live URL (typically `https://USERNAME.github.io/meal-planner/`).
5. Open the published URL in Safari. Tap **Share → Add to Home Screen** (enable **Open as Web App** if offered) → Add. Open the app online at least once to cache the files. You may now stop the Codespace.

To preview in Codespaces before committing, run `python3 -m http.server 8000` and open the forwarded port. Use the published HTTPS URL for the final home screen installation.

## Use

- **Today:** daily meals, per-person calories, and cook/leftover reminders.
- **Plan:** switch weeks and tap a day to see the meals.
- **Shop:** weekly groceries, checkboxes, hide checked, copy list, reset. Amounts include the two people's breakfasts and snacks. Round up to package sizes as needed and check your pantry.
- **Cook:** scheduled batch recipes, step-by-step directions, scalable ingredient amounts. Scaling does not alter the weekly plan or grocery quantities.
- **Recipes:** search by recipe name or ingredient.
- **Settings:** start date (defaults to the upcoming Sunday, or today if Sunday), import a new plan, export JSON and complete backups.

All checkmarks and imported plans are stored in the current browser/device. There is no shared database or login. To keep two phones synchronized, you can manually transfer backup JSON files (import replaces data; it does not merge). Save periodic backups to Files to protect against browser storage clearing. The GitHub Pages site and bundled meal plan are public; never put sensitive information or credentials in the repository.

## Monthly updates

Export the meal plan from Settings, then provide the exported JSON to ChatGPT with the next month's requirements and ask for an updated JSON conforming to the existing schema. Import the new plan in Settings. No GitHub redeployment is needed for local imports. To set the default for everyone, replace `meal-plan.json` in the repository and increment the cache version in `sw.js`, then commit and push.

See [PLAN-FORMAT.md](PLAN-FORMAT.md) for schema details. A complete backup also includes settings and shopping progress, and can be imported in the same way.

## Nutrition and timing

The numbers are estimates from typical ingredient calorie values. Every day in the bundled plan is between 1,900 and 2,100 estimated calories per person. Brand differences, cooking losses, and actual portion sizes can affect totals. The main meal cooking times assume thawed proteins, small evenly cut pieces, concurrent cooking and enough pan/oven capacity. Always verify food is properly cooked. See the app's cooking guide for links to USDA food safety guidance. Confirm packaged foods are dairy-free and free of unwanted ingredients.

## Files

- `index.html`, `styles.css`, `app.js`: application
- `meal-plan.json`: complete initial meal plan
- `manifest.json`, `sw.js`, `icons/`: PWA installation and offline support
- `.nojekyll`: serves static files directly on GitHub Pages
- `PLAN-FORMAT.md`: instructions for future plan generation

No npm install, build step, API key, account beyond GitHub, or server-side code is needed.
