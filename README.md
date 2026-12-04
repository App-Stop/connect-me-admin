# Connect Me – Admin Panel

React 18 + TypeScript + Vite 5 + Tailwind CSS 3 + React Router 6 + TanStack Query. Same stack and brand tokens as the landing page (`connect-me-landing`), dark theme only.

Built from the backend guide (`00-index.md` to `14-errors-and-reference.md`). All 38 calls of chapter 14 are used.

## Setup

Requires Node.js 18 or newer.

```bash
npm install
cp .env.example .env     # set VITE_API_BASE_URL
npm run dev              # http://localhost:5173
npm run build            # production build in dist/
npm run preview
```

`VITE_API_BASE_URL` is the backend base URL without a trailing slash:

| Environment | Value |
| --- | --- |
| Development server | `https://api.dev.connectme.appstopworkforce.com` |
| Local backend | `http://localhost:3050` |

The development server is shared and holds test data. The test admin account is in chapter 2, section 11 of the backend guide. Do not put its password in the code.

## Screens

| Route | Chapter | What it does |
| --- | --- | --- |
| `/login`, `/forgot-password`, `/verify-code`, `/reset-password` | 2 | Sign in and password recovery |
| `/profile`, `/profile/password` | 2 | Profile, change password, sign out |
| `/` | 3 | Dashboard numbers, queue cards, estimated revenue |
| `/users`, `/users/:id` | 4, 5 | User list, details, activity tabs, deactivate / reactivate |
| `/waitlist` | Waitlist guide | Website waitlist (read-only). Settings has a "Website waitlist" section, the dashboard a Waitlist card, the user details a "Waitlist member" label |
| `/dates`, `/dates/:id` | 7 | Date list and details (read-only) |
| `/broadcasts`, `/broadcasts/:id` | 6 | Broadcast list and details (read-only) |
| `/subscriptions`, `/subscriptions/plans`, `/subscriptions/:id` | 8 | Subscriptions, plans, event log (read-only) |
| `/reports/user`, `/reports/date`, `/reports/:kind/:id` | 9 | Both report queues, one set of screens |
| `/tickets`, `/tickets/:id` | 10 | Support tickets |
| `/notifications`, `/notifications/new`, `/notifications/:id` | 11 | Send, plan, edit, cancel, retry, hide messages |
| `/settings` | 12 | The 16 platform settings |

## Structure

- `src/api/client.ts` – one fetch wrapper: token header, no empty filters, `ApiError`, 401 handling
- `src/api/hooks.ts` – every call as a TanStack Query hook
- `src/api/types.ts` – response types
- `src/auth/AuthContext.tsx` – session: `GET /admin/me` on start, login, logout
- `src/components/ui/` – buttons, forms, modal, tabs, pagination, toasts, states
- `src/components/shared/` – person cell, row cards (one component per record kind, used in lists and in user activity)
- `src/pages/` – one file per area
- `tailwind.config.js` – brand colours copied from the landing page

## Rules from the guide that the code follows

- A `401` anywhere deletes the token and shows the login screen. "No connection" does not delete it.
- Filters live in the URL. Only the parameters of each chapter are sent. Empty values and invalid date ranges are never sent.
- Status tabs use `counts` and `pagination` from inside `data`.
- After a change call the screen uses the `data` of the response. A `409` loads the record again.
- `hasAccess` (not `status`) decides "Premium". Revenue is labelled "Estimated" and uses the `currency` of the response.
- The reset token stays in memory only.
- `usageLimitsEnabled` turning on, sending a message now, deactivating a user and saving settings all ask for confirmation.
- The date-report reason filter is built from `GET /admin/field-options`, not from the code.

## Deploy

Standard Vite project. `vercel.json` serves `index.html` for every path.
