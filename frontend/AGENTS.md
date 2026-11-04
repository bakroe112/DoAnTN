<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

Alway read design.md in .kiro/steering
<!-- END:nextjs-agent-rules -->

# Project rules

Follow these project rules from the repository root:

- `../.kiro/steering/comment-style.md`: In TypeScript and JavaScript, use line comments with two spaces after `//` instead of standalone block comments. Preserve JSX comments and the meaning and line breaks of converted comments. Do not use the em dash character; use a hyphen instead.
- `../.kiro/steering/file-size.md`: Keep each TypeScript and JavaScript file within 200 lines of code. Split services by functionality with barrel exports, components into sub-components or hooks, and utilities by domain. Generated files are exempt.
- `../.kiro/steering/no-auto-md.md`: Do not create Markdown files unless the user explicitly requests them. Communicate explanations and summaries in chat.
