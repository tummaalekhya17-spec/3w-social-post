# Commonplace — Mini Social Post Application

<p align="center">
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" />
  <img src="https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" />
</p>
A full-stack social feed built for the 3W Full Stack Internship Assignment (Round 1).

---

## 🌐 Live Demo

[Launch Commonplace](https://3w-social-post.vercel.app)

## 📌 Project Overview

Commonplace is a full-stack social posting application designed to provide a simple, responsive and interactive platform for sharing content and connecting with users.

The application was developed using the MERN stack as part of the 3W Full Stack Internship Assignment.

## 🎯 Problem Statement

Social platforms require efficient content management, user authentication, interactive engagement and responsive interfaces.

Commonplace addresses these requirements through a lightweight social feed that allows users to create posts, share images, interact through likes and comments, and discover relevant content.

## 🚀 Project Highlights

| Feature | Capability |
|---|---|
| User Authentication | Email and password with JWT authentication |
| Content Creation | Text, image and mixed-content posts |
| Social Engagement | Likes, unlikes and comments |
| Search | Global post and user search |
| Feed Management | Sorting and My Posts filter |
| User Interface | Responsive dark and light themes |
| Database | MongoDB with Mongoose |
| Performance | Cursor-based pagination and image compression |
| Security | Password hashing and input validation |

## 💡 Project Objectives

- Develop a responsive full-stack web application.
- Implement user authentication and authorization.
- Enable interactive social posting and engagement.
- Integrate frontend, backend and database components.
- Improve usability through search, sorting and filtering.

## 🔄 Application Workflow

```text
      Register / Login
              |
              v
       User Authentication
              |
              v
         Social Feed
              |
              v
    Create / View Posts
              |
              v
      Likes and Comments
              |
              v
      Search and Filter
              |
              v
       Database Storage
```

## 🏗️ System Architecture

```text
       User / Browser
              |
              v
      React + Vite UI
              |
              v
         REST API
              |
              v
     Node.js + Express.js
              |
              v
      MongoDB + Mongoose
```

## 🔮 Future Enhancements

- Real-time messaging and notifications.
- User profile customization.
- Follow and unfollow functionality.
- Content moderation.
- Personalized feed recommendations.

---
## Features

- Email/password signup and login with unique usernames.
- Public, newest-first feed for posts from all users.
- Authenticated text-only, image-only or mixed posts.
- Like/unlike any post; see the usernames of people who liked it.
- Comments, commenter usernames and live counts.
- Responsive desktop/mobile layout, dark/light theme, global post/user search and feed ordering by newest, likes or comments; My Posts filter.
- Cursor-based pagination, image compression, input validation, hashed passwords and JWT authentication.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, basic CSS, Lucide icons |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Hosting (target) | Vercel (frontend), Render (backend), MongoDB Atlas |

No Tailwind CSS. There are exactly two application collections: `users` and `posts`. Likes and comments are embedded inside posts. Images are compressed as JPEG in the browser and stored as data URLs within posts, so no external image storage or third collection is required.

## Project structure

```
3w-social-post/
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # feed, login/signup, composer, post cards
│   │   ├── api.js        # REST API client
│   │   ├── image.js      # image compression
│   │   └── styles.css    # responsive CSS
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── models/       # User and Post schemas
│   │   ├── routes/       # Authentication and post APIs
│   │   ├── app.js        # Express middleware and routes
│   │   ├── auth.js       # JWT helpers
│   │   ├── validation.js # input validation
│   │   └── server.js    # DB connection + API startup
│   ├── test/             # Validation and MongoDB integration tests
│   ├── .env.example
│   └── package.json
├── DEPLOYMENT.md
└── render.yaml
```

## Run locally (Windows or macOS/Linux)

Install Node.js 22 or newer. Install MongoDB Community Server locally, or use an Atlas cluster and connection string. Open the extracted project folder in VS Code.

### Terminal 1 — backend

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

On macOS/Linux, use `cp .env.example .env` instead of Copy-Item. Edit backend/.env and set MONGODB_URI and JWT_SECRET. Use a randomly generated secret rather than the example text:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Paste the generated output as JWT_SECRET. Then run:

```bash
npm run dev
```

### Terminal 2 — frontend

From the project root:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

On macOS/Linux use `cp` as above. Open http://localhost:5173. The API runs at http://localhost:5000/api. To check the database connection, open http://localhost:5000/api/health.

## REST API

| Method | Route | Authentication | Purpose |
| --- | --- | --- | --- |
| GET | /api/health | No | Database readiness |
| POST | /api/auth/signup | No | Register username, email, password |
| POST | /api/auth/login | No | Receive JWT and account |
| GET | /api/auth/me | Bearer JWT | Current account |
| GET | /api/posts?limit=5&cursor=... | No | Public feed; optional cursor, sort (latest/liked/discussed), q (search text) |
| GET | /api/posts?author=... | No | Filter posts by author ID |
| POST | /api/posts | Bearer JWT | Create text and/or image (data URL) |
| PUT | /api/posts/:id/like | Bearer JWT | Set like state using {"liked":true/false} |
| POST | /api/posts/:id/comments | Bearer JWT | Add {"text":"..."} comment |

## Data model

- `users`: username, email, passwordHash, timestamps. Unique indexes enforce email and username uniqueness. Passwords are hashed with bcrypt; never returned by an API.
- `posts`: author (userId + username), text, image, likes (embedded user IDs and usernames), comments (embedded user IDs, usernames, text and dates), timestamps. The createdAt/_id compound index supports stable pagination.
- Authentication: JWT signed using a server-only secret, valid for seven days. The browser stores the token locally and sends it with protected requests.

## Tests

From backend, run `npm test`. Integration tests launch a disposable MongoDB instance via mongodb-memory-server (requires a binary download on the first run). Alternatively set TEST_MONGODB_URI to a development MongoDB connection string; the tests use and drop a separate uniquely named test database. The tests check signup, duplicate accounts, invalid login, password hashing, auth protection, three post types, pagination, likes, persisted comments, and collection names.

From frontend, run `npm run build` to create a production build.

## Deployment

Follow [DEPLOYMENT.md](DEPLOYMENT.md) to push a public GitHub repository, create an Atlas cluster, deploy the API on Render and deploy the React app on Vercel. The repository contains no real credentials.

## Design decisions and limitations

- Commonplace uses an original slate-blue card-based social feed with switchable dark/light modes and mobile navigation. It takes inspiration from common social-feed conventions in the supplied reference screenshots without reproducing TaskPlanet branding, artwork, rewards, or navigation.
- The application is a mini social app, not a production social network. Images are kept in posts to satisfy the two-collection requirement; object storage is preferable at scale. A post has a 2.5 MB image limit and a 1,000-comment limit; the browser resizes images before upload.
- Counts update immediately in the current user's UI when posting, liking or commenting. Other users see changes when refreshing; WebSocket synchronization is not implemented. Ranked views compute counts at request time; refresh to re-rank after new reactions, because live count changes can move posts between pages.
- A JWT is retained in browser localStorage for this assignment. Production deployments may prefer HttpOnly cookies with CSRF protection, stricter rate-limiting across multiple API instances, and account verification.
- No real accounts, data or credentials are included. Create two test accounts to demonstrate the workflow.
