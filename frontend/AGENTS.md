<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Project rules

Follow these project rules from the repository root:

- `../.kiro/steering/comment-style.md`: In TypeScript and JavaScript, use line comments with two spaces after `//` instead of standalone block comments. Preserve JSX comments and the meaning and line breaks of converted comments. Do not use the em dash character; use a hyphen instead.
- `../.kiro/steering/file-size.md`: Keep each TypeScript and JavaScript file within 200 lines of code. Split services by functionality with barrel exports, components into sub-components or hooks, and utilities by domain. Generated files are exempt.
- `../.kiro/steering/no-auto-md.md`: Do not create Markdown files unless the user explicitly requests them. Communicate explanations and summaries in chat.

## Frontend design rules

- Read `../DESIGN.md` and `../UI_PATTERNS.md` before creating or editing UI.
- Reuse shadcn primitives and the shared compositions in `src/components/ui` and `src/components/shared`.
- Use the semantic tokens in `app/globals.css` and the brand palette in `../DESIGN.md`.
- Never accent any edge of a card, panel, banner, or callout with a border, stripe, or inset shadow. Use a uniform neutral outline when a container needs a border.
- Establish a reading order for headings, primary values, labels, status and actions. Pick tables, lists, definition lists, schedules or disclosure based on the data.
- Keep clinical, medication and financial values grounded in the existing data. Follow current validation, permissions and business rules.
- Check keyboard focus, labels, contrast in both themes, responsive layouts, Vietnamese wrapping and loading, empty and error states. Verify affected user flows in a browser when available.
