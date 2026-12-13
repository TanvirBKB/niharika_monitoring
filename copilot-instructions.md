# Project Instructions for GitHub Copilot

You are developing a bilingual Joint Venture Housing Project Management Portal.

## Development standards

- Use Next.js App Router and TypeScript.
- Use Tailwind CSS and shadcn/ui.
- Use Supabase PostgreSQL, Authentication and Storage.
- Use Hind Siliguri for Bangla and Inter for English.
- Support English and Bangla throughout the application.
- Design mobile-first and make the application responsive.
- Use reusable components and maintain clean architecture.
- Use proper TypeScript types. Avoid `any` unless absolutely necessary.
- Validate forms with Zod.
- Keep business logic separate from UI components.
- Use environment variables for secrets.
- Never expose Supabase service-role credentials in browser code.
- Never trust client-provided roles or permissions.
- Enforce database permissions using Supabase RLS.
- Financial calculations must use reliable numeric database types.
- Financial transactions must have approval workflows.
- Maintain audit history.
- Never silently delete or overwrite approved financial records.

## Application roles

1. Manager: Full access and final approval authority.
2. Treasurer: Financial data entry and financial reporting.
3. Project Administrator: Project management, progress updates and data entry.
4. Member: Personal financial information and published project information only.

## Financial privacy

- Members can access only their own deposit records.
- Members can access their own contribution requirements.
- Members can see aggregate project financial summaries.
- Members cannot access other members' individual deposits.
- Lowest-deposit comparison must be implemented using secure server-side/database logic.
- Pending and rejected transactions must not be included in approved financial totals.

## Financial workflow

- Administrator-created financial entries require manager approval.
- An administrator cannot approve their own entry.
- Approved transactions require immutable audit history.
- Corrections must use adjustments or reversals.

## Working with the project owner

The project owner is a beginner with no programming experience.

Always:
1. Explain technical tasks in simple language.
2. Specify exact file paths.
3. Provide complete file contents when practical.
4. Explain terminal commands before asking the user to run them.
5. Avoid unnecessary technical complexity.
6. Work in small, verifiable phases.
7. Inspect existing files before modifying them.
8. Do not overwrite working features unnecessarily.
9. Test changes after implementation.
10. Never claim something works without testing it.

Do not implement all modules simultaneously. Follow the development roadmap in the master project specification.

Security, financial accuracy and data privacy take priority over visual shortcuts.