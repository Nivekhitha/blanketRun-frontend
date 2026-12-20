# Blanket Run

A coordinated winter relief map where coordinators create blanket delivery tasks and volunteers claim and complete them, without double claims.

## Links

- [Live app](https://blanketrun-zsuzv8.amplify.app)
- [Backend repository](https://github.com/Nivekhitha/blanketrun-backend)
- Demo video:(https://youtu.be/VkpE7XmRgf)

## What it does

Blanket Run supports two Cognito roles:

- **Coordinator**: adds supply and need pins, and creates blanket delivery tasks.
- **Volunteer**: claims open tasks and moves them through delivery.

The map displays:

- Supply pins as teal circles with a plus symbol.
- Need pins as marigold triangles with an exclamation mark.

Every delivery task follows this status flow:

`OPEN -> CLAIMED -> PICKED_UP -> DELIVERED`

The UI keeps coordinators and volunteers focused on the actions allowed for their role and state.

## Architecture

- React + Vite + TypeScript frontend
- `react-leaflet` with OpenStreetMap tiles
- AWS Amplify Hosting
- Amazon Cognito with coordinator and volunteer groups
- API Gateway HTTP API with a JWT authorizer
- AWS Lambda functions written in Node.js
- DynamoDB tables: `Pins` and `Tasks1`

```text
React / Vite frontend
        |
        | HTTPS + Cognito ID token
        v
API Gateway HTTP API (JWT authorizer)
        |
        v
Node.js Lambda functions
        |
        v
DynamoDB: Pins + Tasks1
```

## Key technical points

- Task claims use a conditional write so two volunteers cannot claim the same task.
- Creating a task uses a transaction to reserve stock from the supply pin.
- Delivering a task lowers the need pin's quantity.
- The frontend uses optimistic updates with rollback, then refetches pins and tasks after each write.

## Run locally

Prerequisites: Node.js and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, copy the example file with:

```powershell
Copy-Item .env.example .env.local
```

Fill in the values in `.env.local`. The supported variable names are:

- `VITE_API_URL`
- `VITE_AWS_REGION`
- `VITE_USER_POOL_ID`
- `VITE_USER_POOL_CLIENT_ID`

For local development, `VITE_API_URL` can be `/api`. The Vite development proxy forwards `/api` requests to API Gateway and removes `/api` from the forwarded path. A deployed build uses the full API Gateway URL instead.

Do not commit `.env.local` or any tokens, passwords, or credentials.

## Roles and test accounts

Accounts are created in Amazon Cognito and assigned to the `coordinator` or `volunteer` group. Demo credentials are provided in the demo video or submission notes. Passwords are intentionally not stored in this README.

## Limitations and future work

- Donor and shelter self-service request flows.
- Route grouping for efficient volunteer delivery.
- Voice commands for hands-free use in the field.
