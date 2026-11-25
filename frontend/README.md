# Next.js template

This is a Next.js template with shadcn/ui.

## Chatbot configuration

Set `CHAT_HISTORY_SECRET` in the server environment alongside `GEMINI_API_KEY`.
Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`
and use the same value on every frontend instance in that environment. Rotating
it invalidates chat history tokens in open pages.
Chatbot prompts include group data and are sent to Gemini with LangSmith tracing
disabled. If the old `memories` table or `match_memories` RPC exists, review its
permissions before deployment so legacy data is only accessible to authorized
database administrators.

## Adding components

To add components to your app, run the following command:

```bash
npx shadcn@latest add button
```

This will place the ui components in the `components` directory.

## Using components

To use the components in your app, import them as follows:

```tsx
import { Button } from "@/components/ui/button";
```
