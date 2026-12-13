# Quizzes App — Knowledge Domain

A reference for how this app works end to end: what it does, how state moves, how it talks to the backend, and where the sharp edges are.

---

## 1. What the app is

A **React SPA (Vite + Tailwind)** for taking quizzes, with an **admin panel** for building them. There is **no backend in this repo**. Everything goes to a hosted REST API:

```
https://lws-quiz-api.onrender.com/api
```

Two roles:

| Role    | Can do |
|---------|--------|
| guest   | See the quiz list on `/`, register, log in |
| `user`  | Take a quiz once, see their result, see the leaderboard |
| `admin` | Everything a user can, plus create/delete quizzes, add/edit/delete questions, publish/unpublish |

Deployed on **Vercel** as a static SPA. [vercel.json](../vercel.json) rewrites every path to `index.html` so deep links like `/result_page` work after a refresh.

---

## 2. Tech stack

| Concern        | Choice |
|----------------|--------|
| Build / dev    | Vite 5 (`npm run dev`, `npm run build`) |
| UI             | React 18, Tailwind 3 (+ `@tailwindcss/aspect-ratio`) |
| Routing        | `react-router-dom` v6 (`BrowserRouter`) |
| Forms          | `react-hook-form` |
| HTTP           | `axios` (one shared instance + interceptors) |
| Global state   | React Context (`AuthContext`, `QuizIdContext`) persisted to `localStorage` |
| Local state    | `useState`, plus one `useReducer` on the quiz page |

---

## 3. Folder map

```
src/
├── main.jsx                 # Provider tree + Router
├── App.jsx                  # All routes
├── API/index.js             # axios instance `api`
├── hooks/
│   ├── useAuth.js           # reads AuthContext
│   └── useAxios.js          # attaches token + 401 refresh interceptors to `api`
├── context/index.js         # AuthContext, QuizIdContext
├── providers/
│   ├── auth-provider.jsx    # auth state  <-> localStorage["auth"]
│   └── quiz-id-provider.jsx # quizId state <-> localStorage["quizId"]
├── routes/
│   ├── private-routes.jsx   # role user|admin, else /login
│   └── admin-routes.jsx     # role admin, else /unauthorized
├── reducers/attend-quiz-reducer.jsx  # quiz fetch state + option shuffling
├── actions/index.js         # reducer action types
├── utils/common-functions.js # shuffleArray, getOrdinalSuffix
├── pages/                   # one file per route (see §5)
└── components/              # auth forms, cards, layout, admin widgets
```

---

## 4. Application bootstrap

[src/main.jsx](../src/main.jsx) builds this tree:

```
<StrictMode>
  <AuthProvider>          // { auth, setAuth }
    <QuizIdProvider>      // { quizId, setQuizId }
      <BrowserRouter>
        <App />           // <Routes>
```

Both providers do the same thing:

1. On first render, read their key from `localStorage` (`"auth"` / `"quizId"`), or fall back to `{}`.
2. On every change, write the value back to `localStorage`.

So **a page refresh keeps you logged in and remembers which quiz you were on**.

### Shape of `auth`

```js
{
  user: { id, full_name, email, role: "user" | "admin", ... },
  authToken: "<JWT access token>",
  refreshToken: "<JWT refresh token>"
}
```

### Shape of `quizId`

A plain string id (e.g. `"abc123"`). It is `{}` until the first quiz is picked.

---

## 5. Routes

Defined in [src/App.jsx](../src/App.jsx).

| Path | Guard | Page | Purpose |
|------|-------|------|---------|
| `/` | public | `HomePage` | List all quizzes |
| `/login` | public | `LoginPage` | Log in |
| `/register` | public | `RegistrationPage` | Sign up |
| `/unauthorized` | public | `UnauthorizedPage` | Shown when a non-admin hits `/admin/*` |
| `*` | public | `NotFoundPage` | 404 |
| `/quiz_page` | Private | `QuizPage` | Take the quiz selected in `quizId` |
| `/result_page` | Private | `ResultPage` | Your answers + score |
| `/leaderboard_page` | Private | `LeaderBoardPage` | Top 5 + your rank |
| `/admin/dashboard` | Admin | `Dashboard` | All quizzes (admin view) |
| `/admin/quiz_set` | Admin | `QuizSetPage` | Create a new quiz (title + description) |
| `/admin/quiz_set_entry_page` | Admin | `QuizSetEntryPage` | Manage the questions of `quizId`, publish/unpublish |

**Guards are client-side only.** They read `auth.user.role` once on mount. Real enforcement happens on the backend, which checks the bearer token.

Notice that **no route has a `:id` param**. The "current quiz" is carried by `QuizIdContext` (and `localStorage`), not the URL.

---

## 6. Backend sync — how the app talks to the API

### 6.1 The axios layer

[src/API/index.js](../src/API/index.js) creates one shared instance:

```js
export const api = axios.create({ baseURL: 'https://lws-quiz-api.onrender.com/api' })
```

Every page passes an **absolute** URL built from the env var:

```js
api.get(`${import.meta.env.VITE_SERVER_BASE_URL}/quizzes`)
```

Axios ignores `baseURL` when given an absolute URL, so **`VITE_SERVER_BASE_URL` in [.env](../.env) is what decides the server**, and `baseURL` only matters if someone writes a relative path. Both point at the same host today. If you change one, change the other.

> `VITE_` variables are baked into the bundle at **build time**. On Vercel, the value comes from the committed `.env` unless it is overridden in project settings.

### 6.2 `useAxios()` — tokens and refresh

[src/hooks/useAxios.js](../src/hooks/useAxios.js) is called by every page that hits a protected endpoint. In a `useEffect` keyed on `auth`, it attaches two interceptors to the shared `api`, and removes them on cleanup:

**Request interceptor.** If `auth.authToken` exists, it adds `Authorization: Bearer <token>`.

**Response interceptor (silent refresh).**

```mermaid
sequenceDiagram
    participant Page
    participant api as axios api
    participant Server
    Page->>api: GET /quizzes/:id
    api->>Server: Bearer accessToken
    Server-->>api: 401 (expired)
    api->>Server: POST /auth/refresh-token { refreshToken }  (plain axios, no interceptors)
    alt refresh OK
        Server-->>api: { data: { accessToken } }
        api->>api: setAuth({...auth, authToken: new})  → localStorage
        api->>Server: retry original request with new token (once, _retry flag)
        Server-->>Page: 200
    else refresh fails
        api->>api: setAuth({}), remove localStorage["auth"]
        api-->>Page: throw → page shows <Error/>
    end
```

Login and register use **plain `axios`**, not `api`, because no token exists yet.

### 6.3 API contract used by the frontend

This is inferred from how the code reads the responses. The backend is external, so treat it as the client's expectations, not an official spec.

**Auth**

| Method | Endpoint | Body | Success | Response used |
|---|---|---|---|---|
| POST | `/auth/register` | `{ full_name, email, password, confirmPassword, role? }` (`role:"admin"` if the box is ticked) | 201 | — |
| POST | `/auth/login` | `{ email, password }` | 200 | `data.data.user`, `data.data.tokens.{accessToken, refreshToken}` |
| POST | `/auth/refresh-token` | `{ refreshToken }` | 200 | `data.data.accessToken` |

**User / quiz-taking**

| Method | Endpoint | Body | Response used |
|---|---|---|---|
| GET | `/quizzes` | — | `data.data[]` → `{ id, title, description, thumbnail, is_attempted }` (only published quizzes) |
| GET | `/quizzes/:id` | — | `data.data` → `{ title, description, stats.total_questions, questions[{ id, question, options[], correctAnswer, marks }] }` |
| POST | `/quizzes/:id/attempt` | `{ answers: { [questionId]: "<option text>" } }` | 200 |
| GET | `/quizzes/:id/attempts` | — | `data.data.quiz.{ title, total_marks }`, `data.data.attempts[{ id, user.full_name, submitted_answers[{ question_id, answer }], correct_answers[{ answer, marks }] }]` |

**Admin**

| Method | Endpoint | Body | Response used |
|---|---|---|---|
| GET | `/admin/quizzes` | — | **raw array** in `data`, not `data.data` → `[{ id, title, description, status: "draft"\|"published", Questions[] }]`. Note the capital **Q**. |
| POST | `/admin/quizzes/` | `{ title, description }` | 201, `data.data.id` |
| PATCH | `/admin/quizzes/:id` | `{ status, title }` | 200 |
| DELETE | `/admin/quizzes/:id` | — | 200 |
| POST | `/admin/quizzes/:id/questions` | `{ question, options[4], correctAnswer }` | 201 |
| PATCH | `/admin/questions/:questionId` | `{ question, options[4], correctAnswer }` | 200 |
| DELETE | `/admin/questions/:questionId` | — | 200 |

`correctAnswer` is the **option text**, not an index. The admin form keeps a `selectedOption` index and turns it into text before sending.

### 6.4 Sync model

- **No cache, no global data store.** Each page fetches on mount in its own `useEffect` and keeps the result in local state.
- **Refetch after mutation** uses a `refreshKey` counter. Dashboard and QuizSetEntryPage bump `refreshKey`, which re-runs the fetch effect. There are no optimistic updates.
- **Scores are computed on the client** (§7.3, §7.4) from raw attempts and correct answers the server returns.
- **Loading/error UI:** most pages use `loading`/`error` state → `<Loading/>` / `<Error/>`. Admin pages only `console.error`.

---

## 7. User flows

### 7.1 Register and log in

```mermaid
flowchart LR
  R[/register/] -- POST /auth/register 201 --> L[/login/]
  L -- POST /auth/login 200 --> S{{setAuth: user + tokens<br/>→ localStorage}}
  S -- "Login as Admin" ticked --> AD[/admin/dashboard/]
  S -- not ticked --> H[/ /]
```

- The **"Login as Admin" checkbox only picks where you land**. It does not grant anything. If a `user` ticks it, `AdminRoutes` sends them to `/unauthorized`.
- **"Register as Admin"** sends `role: "admin"`, and the backend decides whether to accept it.
- **Logout** (Header, Sidebar, QuizPage) runs `setAuth({})`, removes `localStorage["auth"]`, and navigates to `/login`. There is no server-side logout call, so the refresh token stays valid until it expires.

### 7.2 Browse and take a quiz

```mermaid
flowchart TD
  H["/ HomePage<br/>GET /quizzes"] --> C{QuizCard click<br/>setQuizId id}
  C -- is_attempted=false --> Q[/quiz_page/]
  C -- is_attempted=true --> RS[/result_page/]
  Q --> F["GET /quizzes/:quizId<br/>reducer: FETCHING → FETCHED<br/>(options shuffled)"]
  F --> N["One question at a time<br/>Next: answers[id] = givenAnswer"]
  N -- last question --> SUB["Submit<br/>POST /quizzes/:quizId/attempt<br/>{answers}"]
  SUB --> RS
```

QuizPage details ([src/pages/quiz-page.jsx](../src/pages/quiz-page.jsx)):

- `useReducer(QuizReducer)` holds `{ quizData, loading, error }`. On `DATA_FETCHED`, the reducer **shuffles each question's options** (`shuffleArray`).
- Local state: `currentQuestionIndex`, `givenAnswer` (current pick), and `answers` (a `{ [questionId]: optionText }` map).
- Only forward navigation. There is no Back button and no "must answer" check. An unanswered question is sent as `""`.
- A guest who clicks a card is sent from `/quiz_page` to `/login` by `PrivateRoutes`.

### 7.3 Result

[src/pages/result-page.jsx](../src/pages/result-page.jsx) fetches **in parallel**:

1. `GET /quizzes/:id/attempts`, then finds the attempt where `attempt.user.full_name === auth.user.full_name`
2. `GET /quizzes/:id`, which gives the questions with `correctAnswer` and `marks`

It merges `submittedAnswer` into each question by `question_id`. Then it counts:

- `correct` / `wrong`
- `marks` = sum of `marks` for the correct ones
- percentage = `marks * 100 / quiz.total_marks`

Each question is drawn green or red. "View Leaderboard" navigates with `state: { questionsData }`, so the leaderboard can show your stats without fetching again.

### 7.4 Leaderboard

[src/pages/leaderboard-page.jsx](../src/pages/leaderboard-page.jsx):

1. `GET /quizzes/:id/attempts`
2. Scores every attempt: `submitted_answers[i].answer === correct_answers[i].answer` adds `correct_answers[i].marks`. This is **matched by array index**.
3. Sorts descending and gives **dense ranks** (ties share a rank, and the next rank is +1).
4. Finds your rank by `full_name`, shows the top 5, and formats ranks with `getOrdinalSuffix` (1st, 2nd…).
5. Your marks, correct and wrong come from `location.state.questionsData` (passed from Result).

---

## 8. Admin flows

```mermaid
flowchart TD
  D["/admin/dashboard<br/>GET /admin/quizzes"] -- "+ Create" --> QS["/admin/quiz_set<br/>POST /admin/quizzes {title, description}"]
  QS -- 201: setQuizId(new id) --> E
  D -- "card click: setQuizId(id)" --> E["/admin/quiz_set_entry_page<br/>GET /admin/quizzes → find(id)"]
  D -- "trash icon" --> DEL["DELETE /admin/quizzes/:id → refreshKey++"]
  E -- Save --> AQ["POST /admin/quizzes/:id/questions"]
  E -- "Edit → Update" --> UQ["PATCH /admin/questions/:qid"]
  E -- Delete --> DQ["DELETE /admin/questions/:qid"]
  E -- "Publish / Unpublish" --> P["PATCH /admin/quizzes/:id<br/>{status: draft⇄published, title}"]
```

QuizSetEntryPage ([src/pages/admin-pages/quiz-set-entry-page.jsx](../src/pages/admin-pages/quiz-set-entry-page.jsx)):

- There is no "get one admin quiz" call. It fetches **all** admin quizzes and `find`s the one matching `quizId`.
- **A single `react-hook-form` form** does both add and edit. `isEditing` picks the submit handler (`submitForm` or `handleUpdateQuestion`). "Edit Question" on a card loads that question into the form via `reset(singleQuestion)`.
- **The form needs exactly 4 options**, with a radio for the correct one.
- **Publish is a toggle** (`draft ⇄ published`). It is disabled when the quiz has 0 questions. Deleting the last question calls the same toggle so the quiz isn't left published while empty.
- Quizzes start as `draft`. Only `published` quizzes show up on the public `/` list.

Sidebar entries "Settings", "Manage Users" and "Manage Roles" are placeholders (`href="#"`).

---

## 9. Known issues and gotchas

These are worth knowing before you change anything. The list goes from most to least impactful.

| # | Where | Issue | Effect |
|---|---|---|---|
| 1 | QuizPage Submit | Submit is a `<Link to="/result_page">` whose `onClick` starts the POST without awaiting it | Navigation happens **before** the attempt is saved. ResultPage can fetch attempts too early and show no answers. Fix: use a `<button>` and `await` the POST, then `navigate`. |
| 2 | Result / Leaderboard | The user's attempt is found by `full_name` instead of user id | Two users with the same name get each other's results/rank. |
| 3 | Leaderboard scoring | Compares submitted vs correct by **array index**; Result compares by `question_id` | Scores can differ between the two pages if the server's arrays aren't in the same order. |
| 4 | QuizSetEntryPage `handleDelete` | Deleting the last question calls the publish **toggle** | If the quiz was `draft`, deleting its last question **publishes** an empty quiz. It should set `status:"draft"` explicitly. |
| 5 | useAxios response interceptor | Reads `error.response.status` without a null check | A network error or CORS failure (no `response`) throws a TypeError instead of a clean error. |
| 6 | `<Error/>` component | Destructures `{status, code, message}` from `error` | QuizPage passes `error.message` (a string), so the error screen renders empty. |
| 7 | QuizIdProvider | Defaults to `{}` | Opening `/quiz_page` directly before picking a quiz calls `/quizzes/[object Object]`. |
| 8 | Leaderboard | Your stats come from `location.state` | Refreshing or opening `/leaderboard_page` directly shows blank marks, correct and wrong. |
| 9 | Login form | `console.log` of the access token | The token leaks to the browser console. Remove it. |
| 10 | Token storage | Tokens live in `localStorage` | Any XSS can read them. This is common in demo apps; an httpOnly cookie would be safer. |
| 11 | useAxios usage | Every component that calls `useAxios()` (e.g. each `AdminCard`) adds its own interceptor pair to the **shared** `api` | Works, but N cards means N interceptors. It is cleaner to install interceptors once, at the provider level. |
| 12 | `shuffleArray` | `sort(() => Math.random() - 0.5)` | The shuffle is biased (not uniform). Fisher–Yates would fix it. |
| 13 | Header | Always shows both Login and Logout | Cosmetic. It should switch on `auth.user`. |
| 14 | QuizPage | Options are `type="checkbox"` but behave like radios; the "Participation" badge shows the question number | Cosmetic / labeling. |
| 15 | API base URL | Set in two places (`API/index.js` hardcoded, `.env` used in calls) | They can drift. Pick one, ideally `baseURL: import.meta.env.VITE_SERVER_BASE_URL` with relative paths. |

---

## 10. Local dev and deploy

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # → dist/
npm run preview
npm run lint
```

- The backend runs on Render's free tier, so **the first request after idle can take ~30–60 s** (cold start). This is not a frontend bug.
- Deploy: push to `main`, and Vercel builds with `vite build`. The SPA rewrite is in `vercel.json`.
- To point at another backend, change `VITE_SERVER_BASE_URL` (and `src/API/index.js`), then rebuild.

---

## 11. Glossary

| Term | Meaning |
|---|---|
| Quiz / Quiz set | A titled collection of questions (`/quizzes/:id`) |
| Question | `{ id, question, options[4], correctAnswer (text), marks }` |
| Attempt | One user's submission for one quiz. A user gets one attempt per quiz (`is_attempted`). |
| `status` | `draft` (admin only) or `published` (visible on `/`) |
| `quizId` | The "currently selected quiz", kept in context + `localStorage` instead of the URL |
| `refreshKey` | A counter bumped to make a page refetch after a mutation |
