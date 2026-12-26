# Deployment and submission guide

The assignment requires a public GitHub repository and live deployment through Vercel, Render and MongoDB Atlas. The source code is ready; you need your own authenticated accounts on those services. Keep API keys, database passwords and JWT secrets private.

## 1. Upload to GitHub

1. Sign in at https://github.com and create a new **public** repository called `3w-social-post`. Leave it empty (do not initialize a README if using the commands below).
2. Extract the project ZIP. In VS Code, open the inner `3w-social-post` directory (it must contain frontend, backend and README.md).
3. Open the terminal from that directory. If Git isn't installed, install Git first. Run:

```bash
git init
git add .
git commit -m "Build mini social post application"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/3w-social-post.git
git push -u origin main
```

Replace YOUR_USERNAME. Sign in when Git prompts you. Alternatively, use GitHub Desktop to publish the local folder as public. Check that both frontend and backend folders appear on GitHub. Never commit any .env file; .gitignore excludes them. The public GitHub repository URL is one of your submission links.

## 2. Set up MongoDB Atlas

1. Visit https://cloud.mongodb.com, sign in, and create a project named Commonplace.
2. Create a free development cluster if available.
3. Under Database Access, add a database user with a strong unique password and read/write access to the `socialpost` database. This is distinct from your Atlas login.
4. Under Network Access, allow the IP ranges used by your Render service (see the next step) and your own IP if testing locally.
5. In Atlas, choose Connect → Drivers → Node.js. Copy the connection string, replace the password placeholder (percent-encode special characters), and put `socialpost` as the database in the URL path.

Example structure only (NOT a real connection string):

```
mongodb+srv://USERNAME:PASSWORD@YOUR-CLUSTER.mongodb.net/socialpost?retryWrites=true&w=majority
```

No collections need to be created manually. On startup the application creates users and posts.

## 3. Deploy the backend on Render

1. Sign in at https://dashboard.render.com. Choose New → Web Service and connect your public GitHub repository.
2. Configure the following:

| Field | Value |
| --- | --- |
| Service name | commonplace-api (or a unique name) |
| Language | Node |
| Root directory | backend |
| Build command | npm ci --omit=dev |
| Start command | npm start |
| Health check path | /api/health |
| Instance | Free if available and suitable |

3. Generate a JWT secret in a local terminal: `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
4. Add environment variables to the Render service:

| Key | Value |
| --- | --- |
| MONGODB_URI | Your Atlas connection string, kept private |
| JWT_SECRET | Your new random secret, kept private |
| NODE_ENV | production |
| NODE_VERSION | 22 |
| CLIENT_ORIGIN | Initially http://localhost:5173; update after Vercel deploy |

5. Render will assign PORT automatically; do not bind to a fixed port in production.
6. Once the service is created, open its Connect → Outbound tab to find all regional outbound IP ranges. Add those ranges to the Atlas Network Access list, then trigger a new deployment if the database connection initially failed.
7. Wait for successful deployment. Open the Render URL followed by `/api/health`. A healthy deployment returns `{"status":"ok"}`. Copy its base URL, e.g. https://YOUR-SERVICE.onrender.com (this is only a placeholder).

The optional render.yaml allows Blueprint deployment with the same settings, generating a JWT secret automatically. You still supply the database URI and frontend origin privately, and allowlist the service IP ranges.

## 4. Deploy the frontend on Vercel

1. Sign in at https://vercel.com and choose Add New → Project. Import your GitHub repository.
2. Configure:

| Field | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | frontend |
| Build command | npm run build |
| Output directory | dist |
| Install command | npm ci |

3. Add a frontend environment variable named VITE_API_URL with the real Render base URL **plus /api**, e.g. https://YOUR-SERVICE.onrender.com/api.
4. Deploy. Copy the final production URL that Vercel assigns.
5. In Render → Environment, edit CLIENT_ORIGIN to the actual Vercel URL (for example https://YOUR-PROJECT.vercel.app, without a trailing slash). Save/redeploy the backend. This permits API calls from your frontend.
6. Open the Vercel URL. Do not submit the sample URLs shown here; use your real links.

## 5. Verify the live project

Use two new test accounts, not personal passwords.

- Signup, log in, make a text-only post.
- Create an image-only post and one with both text and image.
- Confirm an empty post is rejected.
- Open a separate incognito window and create a second account.
- View the first account's posts, like one, then comment. Verify counts and usernames.
- Unlike it, verify the count decreases; refresh to check persistence.
- Check the feed in a mobile-size window. Create at least six posts and confirm Load more works.
- In Atlas Data Explorer, confirm that the application database has just users and posts.
- Make sure the public repository can be opened when signed out, and the frontend and API work from outside your own computer.

If a free Render service goes to sleep, its first request may take time to start. Give it time and retry; do not submit until the health endpoint and frontend workflow work.

## 6. Submit before the deadline

- Public GitHub repository URL
- Live Vercel frontend URL
- Render backend URL if requested

Submission form: https://forms.gle/eriRaMuN8Tu6t4Rs7

Deadline stated in the assignment: **27 December 2026**. Do not submit by email reply. Submit only after testing the real links and follow any AI-use/disclosure rules.

## Official help

- GitHub: https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github
- Atlas: https://www.mongodb.com/docs/atlas/connect-to-database-deployment/
- Render: https://render.com/docs/deploy-node-express-app
- Render outbound IPs: https://render.com/docs/outbound-ip-addresses
- Vercel Vite: https://vercel.com/docs/frameworks/frontend/vite
