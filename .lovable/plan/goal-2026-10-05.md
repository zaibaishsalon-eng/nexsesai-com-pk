## Goal
Add a professional, responsive multi-page navigation bar that makes the existing AI tools easy to reach.

## Navigation
- Keep the Nexses logo linked to the homepage.
- Add prominent links for **AI Chat**, **Image Generator**, and **Prompts Library**.
- Keep **Pricing**, **Sign in**, and **Get started** available.
- Show the current page clearly when applicable.
- Add a compact mobile menu so all links remain usable on narrow screens.

## Existing pages
Reuse the working routes and their current content:
- `/chat`
- `/image-generator`
- `/prompt-library`

No tool content or backend behavior will be replaced.

## Technical details
- Create one reusable public navigation component using the existing design tokens and button components.
- Use it on the landing page and the three requested tool pages.
- Preserve protected-route behavior for pages that currently require sign-in.
- Verify desktop and mobile layouts, link destinations, and the current build status.