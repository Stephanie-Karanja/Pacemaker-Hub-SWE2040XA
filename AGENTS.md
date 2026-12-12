<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Pacemaker Hub rules
- Shared labels, date helpers and rules live in src/lib/domain.ts (client-safe); tests in src/test/domain.test.ts. Why: one source for screens and server code.
- Volunteers own their rows; staff (coordinator/super_coordinator) read all via public.is_staff(). Roles only in public.user_roles. Why: RLS-enforced access.
- Volunteer accounts are created only by the createVolunteer server function (admin API after an is_staff check); public sign-up is disabled. Why: coordinators issue accounts.
- AI calls (TaRL/CBC plans, chat) go through src/lib/assistant.server.ts with @lovable.dev/ai-gateway streamResponse; plans saved in lesson_plans per week. Why: keep prompts server-side.
- Profile columns a user may edit are limited by column-level GRANT UPDATE. Why: cohort/school/name are set by coordinators.
