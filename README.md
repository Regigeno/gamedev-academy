# GameDev Academy

An interactive, Duolingo-inspired coding platform that teaches beginner-to-advanced 2D video game development directly in the browser.

## Supported Languages & Specialized 2D Environments

### Core Languages
- **Python** — Grid-world fundamentals, game loops, physics, and 2D arcade games
- **JavaScript** — Canvas API, vectors, collisions, state machines, and particle systems
- **HTML5** — `<canvas>` rendering, keyboard/mouse input, sprites, and full browser mini-games
- **C#** — Game classes, structs, `Vector2`, MonoGame/Unity-style `Update`/`Draw` loops, and OOP entities
- **Lua** — LÖVE2D-inspired `love.load` / `love.update` / `love.draw` scripting, tables, and metatables

### Specialized 2D Environments
- **Scratch** — Visual drag-and-drop color-coded block workspace + Green Flag 2D Stage
- **Luau** — Roblox Studio-style 2D Explorer tree, Properties inspector, Output console, and typed Luau runtime
- **GDScript** — Godot-style Scene Tree (`Node2D`, `CharacterBody2D`, `Sprite2D`), Inspector, and GDScript runtime

## Features

- **Winding Skill Path**: Beginner, Intermediate, and Advanced units per language with unlockable milestone mini-games.
- **Diverse Interactive Challenges**: Concept briefings, output prediction, bug hunts, code ordering, live 2D Grid World puzzles, and 60fps Freeform 2D Canvas games.
- **Dual 2D Game Engine**:
  - **Grid World Engine** (Beginner): Tile-based world with step-by-step execution, coordinates, collectibles, and hazards.
  - **Freeform 2D Canvas Engine** (Intermediate/Advanced): 60fps loop, velocity/gravity physics, AABB collisions, keyboard input, and HUD.
- **Full User Accounts & Gamification**: JWT authentication, persistent XP & levels, daily streaks with 14-day heatmap, hearts with practice-to-refill, gems, daily quests, achievement badges, weekly leagues leaderboard, and a persistent Game Sandbox.

## Tech Stack

- **Frontend (`client/`)**: React 18, TypeScript, Vite, Tailwind CSS, Monaco Editor, Lucide Icons
- **Backend (`server/`)**: Node.js, Express, TypeScript, Prisma ORM, SQLite (swappable to PostgreSQL), JWT + bcrypt

## Quick Start

```bash
# 1. Install all dependencies
npm run install:all

# 2. Push database schema & seed leaderboard/demo data
npm run db:push
npm run db:seed

# 3. Start backend (port 4000) and frontend (port 5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

## Deployment

When deployed statically (without a separate backend server), the frontend automatically falls back to an in-browser persistence engine (`localStorage`) so accounts, XP, streaks, hearts, daily quests, badges, leaderboard, and Sandbox games all work out of the box. To connect a hosted Express + PostgreSQL backend later, set `VITE_API_URL` in your hosting environment.

### Deploy to Vercel

1. Import `Regigeno/gamedev-academy` at [vercel.com/new](https://vercel.com/new).
2. Vercel automatically reads `vercel.json` (`client/dist` output + SPA rewrites).
3. Click **Deploy** — no extra configuration required.

### Deploy to GitHub Pages

1. In your GitHub repository, open **Settings -> Pages**.
2. Under **Build and deployment -> Source**, select **GitHub Actions**.
3. Push to `main` (or manually trigger the **Deploy to GitHub Pages** workflow in the **Actions** tab).
4. Your site will be published at `https://regigeno.github.io/gamedev-academy/`.

