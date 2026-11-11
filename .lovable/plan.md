# Browser-based photo tools and BYO-key chat

## User-facing changes
- Replace server-dependent photo enhancement with browser Canvas processing: noise reduction, histogram-based contrast, and unsharp-mask sharpening. Add an interactive before/after comparison.
- Add a protected Photo Compress page with drag-and-drop upload, Low/Medium/High quality, size comparison, and download.
- Add direct OpenAI and Gemini chat using a custom provider key, with the key held only in page memory and cleared when the page reloads. Keep existing saved chat history.

## Technical details
- Put reusable pixel processing and compression helpers in focused client-side modules and test the image algorithms.
- Register the new page in the router and workspace navigation, preserving existing app conventions.
- Keep API calls in the browser only when a user supplies a key; otherwise retain the existing authenticated chat function and quota handling.
- Never persist user API keys in localStorage or IndexedDB. Browser scripts can read those stores; memory-only keys are cleared on reload. Provider rate limits and billing still apply.

## Verification
- Run the photo algorithm tests and project tests covering changed behavior.
- Check current build diagnostics and verify enhancement, compression/download, and direct-key chat flows in the preview where possible.