# Meal plan JSON format (schemaVersion 1)

Use the bundled meal-plan.json as the complete example. Import is available in Settings. The app calculates shopping quantities and calories from the ingredient definitions; do not provide a separate shopping list.

- `schemaVersion`: 1
- `title`: plan title, maximum 160 characters
- `household`: 2
- `calorieGoal`: object with `min: 1900`, `max: 2100`
- `preferences`: array of dietary preference strings
- `items`: object mapping stable IDs to objects containing `name`, `unit`, `kcalPerUnit` (numeric estimated calories per unit), and `category`. Use one unit for each ingredient across all recipes (e.g. rice dry cup, not mixed dry and cooked cups).
- `recipes`: array of objects with `id`, `name`, `kind` ("main", "breakfast", or "snack"), `servings` (4–8 for batch meals; 1 for breakfasts/snacks), `minutes` (0–29), `ingredients` (array of objects with `item` ID and numerical `quantity` for the full recipe), `steps` (array of instruction strings), optional `emoji`, `tag`, and `calories` (recomputed on import).
- `days`: array of 1–35 day objects in chronological order, ideally 28. Each has `breakfast`, `lunch`, and `dinner` recipe IDs, `snacks` (array of snack recipe IDs), and `cook` (array of main recipe IDs to batch cook that day; empty for leftovers days). Cook batches before planned consumption. The app verifies there are enough cooked portions for all planned lunches and dinners.

For a new rotation use 3–4 cooking sessions per week, keeping food storage times in mind. The two people eat one portion each at each meal. A 7-day week needs 28 main portions. Use 8+8+8+4 portions for four batches. Reuse produce, grains and pantry items; use coconut-based dairy-free alternatives where practical; avoid mushrooms and black olives. Calculate each person's daily calories by summing breakfast, lunch, dinner and all snacks, rounding each recipe's calorie estimate per portion. Verify all daily totals are in the requested range. Check labels for packaged foods with potential hidden dairy. Explicitly identify calorie estimates and assumptions.

The app applies grocery quantities according to cook dates for batch recipes and actual planned days for breakfast and snack items. Ingredient quantities are shown before rounding to purchasable package sizes.

A version 2 shared backup uses `{"backupVersion":2,"plan":{...},"state":{"startDate":"YYYY-MM-DD","checks":{...},"cooked":{...}}}`. Version 1 backups are also accepted. Export from the app rather than editing state manually. Import replaces the shared plan and progress for both users and requires an online connection; it does not replace either user's private preferences. Plan JSON must be at most 700 KB (UTF-8).
