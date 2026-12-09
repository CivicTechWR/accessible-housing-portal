# Agent instructions

- This is Next.js 16. Its APIs and file conventions differ from older versions. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code.
- For deployment or environment work, read `local/deployment.md` if it exists.
- Before building a UI control, check `components/ui/` and the shadcn catalog. Add a missing one with `npx shadcn@latest add <name>`.
- Show, hide and rearrange layout with Tailwind breakpoint classes. Use the `useMediaQuery` hook only when the component structure has to change.
- `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test` and `npm run db:check` enforce the other conventions. Run them and read the failure messages.
