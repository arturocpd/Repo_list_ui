# GitHub Repository Viewer

This project is a beginner-friendly example of how to authenticate with GitHub using OAuth 2.0 and show every repository your user can access. It is split into:

- `server/` – a Node.js + Express API that manages the OAuth flow with GitHub and fetches repositories.
- `client/` – a React (Vite) single-page app that guides users through sign-in and renders the repo list.

The instructions below walk you through every step, even if you have zero programming experience.

---

## 1. Register a GitHub OAuth App

1. Go to <https://github.com/settings/developers> (make sure you are logged into the GitHub account you want to use).
2. In the sidebar choose **OAuth Apps** → **New OAuth App**.
3. Fill out the form:
   - **Application name:** Anything you like, e.g., `Repository Viewer`.
   - **Homepage URL:** `http://localhost:5173`
   - **Authorization callback URL:** `http://localhost:4000/auth/github/callback`
4. Submit. GitHub will show you:
   - A **Client ID** (copy it).
   - A **Client Secret** (click “Generate a new client secret” and copy it once; you cannot view it again later).

You will paste both values into the server `.env` file in the next step.

---

## 2. Configure Environment Files

Each app (server and client) reads its settings from an `.env` file. Examples are provided so you can copy them.

```bash
cd /Users/arturorodriguez/Documents/Repositories/Repo_list_ui

# Backend
cp server/env.example server/.env
# edit server/.env and replace the placeholder values:
#   GITHUB_CLIENT_ID=...
#   GITHUB_CLIENT_SECRET=...
# also change SESSION_SECRET to a long random string

# Frontend
cp client/env.example client/.env
```

Leave the default URLs unless you change the ports.

---

## 3. Install Dependencies

Run these commands once inside the repository root. They download the libraries the apps need.

```bash
# Backend libraries
cd server
npm install

# Frontend libraries
cd ../client
npm install
```

---

## 4. Start the Apps Locally

Open two terminal windows/tabs so both processes keep running:

```bash
# Terminal 1 – backend API
cd /Users/arturorodriguez/Documents/Repositories/Repo_list_ui/server
npm run dev

# Terminal 2 – frontend UI
cd /Users/arturorodriguez/Documents/Repositories/Repo_list_ui/client
npm run dev
```

- The API listens on `http://localhost:4000`.
- The UI runs on `http://localhost:5173`.

Vite will print a URL—visit it in your browser.

---

## 5. Use the Interface

1. Open the frontend URL.
2. Click **Continue with GitHub**. A GitHub pop-up asks if you want to authorize the OAuth app you created earlier.
3. After logging in, you are redirected back to the UI and the repo list loads automatically.
4. Use **Refresh** to fetch again or **Log out** to clear the session.

---

## 6. Folder Reference

- `server/index.js` – Express server with `/auth/*` OAuth routes and `/api/repos`.
- `server/env.example` – template for backend secrets.
- `client/src/App.jsx` – React UI logic for authentication prompts and list rendering.
- `client/env.example` – template for frontend configuration.

Feel free to expand the UI (pagination, filters, search) or deploy both apps once you are comfortable running them locally.