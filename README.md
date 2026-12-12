# Pacemaker Hub (TaRL Camp Flow)

A mobile-first web application designed to manage Teaching at the Right Level (TaRL) learning camps, coordinate school cohorts, and streamline daily student attendance and progress tracking.

## Features

- **Role-Based Access Control:** Dedicated workflows for Super Coordinators, Coordinators, and Volunteers.
- **School & Cohort Management:** Organize participating schools, assign volunteers to specific cohorts, and manage student rosters.
- **Mobile-First Attendance Tracking:** Fast, touch-friendly attendance logging built for reliable field use on mobile devices.
- **Progress Notes & Reporting:** Track student learning milestones with concise progress notes and exportable attendance summaries.

## Tech Stack

- **Framework:** React, TypeScript, TanStack Start, Vite
- **Database & Auth:** Supabase, Drizzle ORM
- **Runtime & Package Manager:** Bun / Node.js

## Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com
   cd replit-project-migration
   ```

2. **Install dependencies:**
   ```bash
   bun install
   # or: npm install
   ```

3. **Configure environment variables:**
   Ensure your `.env` file includes your Supabase project credentials and database connection string.

4. **Start the development server:**
   ```bash
   bun run dev
   # or: npm run dev
   ```
