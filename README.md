<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/255c67ee-46a0-4973-a8b6-d0e052fd9943

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Dispatch API configuration

Set `VITE_API_BASE_URL` in `.env.local` to the base URL of the AWS API Gateway
HTTP API. Leave it empty or unset to keep using the local mock API and its
browser `localStorage` data. Vite reads this setting when the dev server or
build starts, so restart the server after changing it.

The HTTP API is expected to expose these JSON routes:

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/pins` | List pins |
| `GET` | `/tasks` | List tasks |
| `POST` | `/pins` | Create a pin |
| `POST` | `/tasks` | Create a task |
| `POST` | `/tasks/{taskID}/claim` | Claim a task |
| `PATCH` | `/tasks/{taskID}` | Update status with `{"status":"PICKED_UP"}` or `{"status":"DELIVERED"}` |

Requests send `Content-Type: application/json`. If the active API session has
an `accessToken`, requests also send it as a Bearer token in `Authorization`.
