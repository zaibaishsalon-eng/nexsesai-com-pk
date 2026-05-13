## Goal
Let users drag & drop a normal photo, add a text prompt, and get an AI-transformed version back — all on the Images page.

## UX
On `/images`, add a new "Transform photo" panel above the gallery:
- Drag & drop zone (or click to pick) for one source image
- Thumbnail preview of the dropped photo with an "X" to clear
- Textarea: "Describe how to transform it" (e.g. "make it a cyberpunk anime portrait")
- Style dropdown (reuse existing styles list)
- "Transform" button → shows spinner → result appears in gallery and as a side-by-side preview (Original → AI)

The existing "Generate from prompt" panel and the existing "Drag & drop to import" zone stay as-is. The new panel is clearly labeled so users know this one *transforms* while the other just *imports*.

## How it works
1. Dropped file is uploaded to the `user-images` bucket (path `${user.id}/source/${uuid}.${ext}`) → get public URL.
2. Call a new edge function `edit-image` with `{ sourceUrl, prompt, style }`.
3. Edge function calls Lovable AI Gateway `google/gemini-2.5-flash-image` with both the image_url and the text instruction (image-edit mode).
4. Returned base64 image is saved into `generated_images` (prompt stored as `Edit: <prompt>`, style = chosen style).
5. Gallery refreshes; toast on success/failure.

## Files
- **New:** `supabase/functions/edit-image/index.ts` — JWT-validated, validates inputs, calls Gateway edit endpoint, returns `{ image_url }`.
- **Edit:** `src/pages/Images.tsx` — add Transform panel, source-file state, `transform()` handler, preview UI.

## Validation & limits
- Max source size 10MB, image/* only
- Prompt 1–1000 chars
- 429 / 402 from Gateway surfaced as friendly toasts (rate limit / credits)

No DB migration needed (reuses `generated_images` and existing bucket).