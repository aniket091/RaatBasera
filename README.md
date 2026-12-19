# Raat Basera

Spot someone sleeping out in the cold, report it in ten seconds, and get them to the nearest night shelter with a free bed.

Built for the WeMakeDevs x AWS Winter hackathon.

## Why

Every winter, people sleeping on Delhi's streets die of cold while night shelters (rain baseras) a few kilometres away have empty beds. Passers-by want to help but don't know who to call. Volunteers want to help but don't know where people are. Shelters know their bed counts but nobody else does.

Raat Basera connects the three:

- **Anyone** can report a person in the cold with a photo and their location. No account needed.
- **Volunteers** see open reports on a live map, claim one, and bring the person to a shelter that actually has room.
- **Shelter staff** keep their free-bed count fresh from a phone, and see who was brought in tonight.
- **The reporter** gets a tracking link and sees when the person is safe.

## Features

- Report in one screen: GPS location, camera photo (compressed in the browser), people count, quick tags
- Duplicate reports within 75 m and 2 hours merge into one, with a "seen 3×" counter
- Only one volunteer can claim a report (DynamoDB conditional write), so nobody waits twice
- Marking someone as sheltered books the beds in the same transaction, and fails if the shelter just filled up
- Claims that sit for 45 minutes go back to open automatically
- Shelters whose bed count is over 3 hours old are flagged as possibly wrong and ranked lower
- Volunteers can close a report as "couldn't find them", "refused", "helped on the spot" or "duplicate"
- Faces in photos are detected with Rekognition and blurred in the volunteer view
- Cold night alerts: at 9 PM IST, if tonight's low is 10°C or less, subscribed volunteers get an email with how many people are waiting
- Full Hindi / English toggle across every screen, including relative times ("10 मिनट पहले")
- Reports survive a bad network: the send is retried, the form is never cleared on failure, and an offline notice shows until the connection is back
- A volunteer's claim counts down live and turns orange in the last 10 minutes
- Works by keyboard: visible focus, sheets close on Escape and hand focus back
- Installable as a PWA, laid out for a 375 px phone first

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    R[Reporter]
    V[Volunteer]
    S[Shelter staff]
  end

  R & V & S --> AMP[Amplify Hosting<br/>Next.js static site]
  V & S -->|sign in| COG[Cognito]
  R -->|photo upload<br/>presigned POST| S3[(S3 photos)]
  R & V & S -->|REST| APIGW[API Gateway HTTP API<br/>Cognito JWT authorizer]
  APIGW --> API[Lambda: api]
  API --> DDB[(DynamoDB<br/>Reports + Shelters)]
  API --> S3
  API --> REK[Rekognition<br/>DetectFaces]
  API --> SNS[SNS topic]
  API --> COG

  EB1[EventBridge Scheduler<br/>every 15 min] --> EXP[Lambda: expire claims] --> DDB
  EB2[EventBridge Scheduler<br/>21:00 IST] --> COLD[Lambda: cold night] --> SNS
  COLD --> OM[Open-Meteo forecast]
  SNS -->|email| V
```

### AWS services

| Service | Used for |
| --- | --- |
| Amplify Hosting | Hosts the Next.js static export |
| Cognito | Volunteer and shelter staff accounts, JWTs for the API |
| API Gateway (HTTP API) | REST API with a Cognito JWT authorizer on protected routes |
| Lambda | API handler, claim expiry job, cold night alert job |
| DynamoDB | Reports (GSIs by status and by shelter) and shelters |
| S3 | Report photos, private, uploaded with presigned POST, expire after 30 days |
| Rekognition | Face detection so volunteers see blurred faces |
| SNS | Cold night email alerts to volunteers |
| EventBridge Scheduler | Runs the two jobs |
| SAM | Infrastructure as code (`backend/template.yaml`) |

## Project layout

```
backend/
  template.yaml        SAM template, all AWS resources
  src/api.ts           API routes
  src/jobs.ts          scheduled jobs
  src/lib/             reports, shelters, claims, uploads, faces, alerts
  scripts/seed.ts      loads shelters into DynamoDB
  scripts/demo.ts      sample reports for a demo
  scripts/shelters.json
  test/                integration tests against DynamoDB Local
web/
  src/app/             pages: /, /report, /track, /login, /volunteer, /shelter
  src/components/
  src/lib/
```

`backend/scripts/shelters.json` is sample data: real shelter areas in Delhi with approximate coordinates, not an official list.

## Run locally

Needs Node 22+ and pnpm.

```bash
pnpm install
pnpm --filter web dev
```

The site runs on http://localhost:3000. Point it at a deployed API by copying `web/.env.example` to `web/.env.local` and filling in the values from the stack outputs.

### Tests

The backend tests run against DynamoDB Local:

```bash
docker run -d --rm --name rb-ddb -p 8000:8000 amazon/dynamodb-local -jar DynamoDBLocal.jar -inMemory
pnpm test
docker stop rb-ddb
```

They cover duplicate merging, the claim race, atomic bed booking, claim expiry and face box padding.

## Deploy

Needs the AWS CLI and SAM CLI, configured with an account (`aws configure`). `ap-south-1` (Mumbai) is closest to Delhi.

### 1. Backend

```bash
cd backend
pnpm build
sam deploy --guided --stack-name raatbasera --capabilities CAPABILITY_IAM
```

Note the outputs: `ApiUrl`, `UserPoolId`, `UserPoolClientId`, `SheltersTable`.

### 2. Seed shelters

```bash
SHELTERS_TABLE=<SheltersTable output> pnpm --filter backend seed
```

This prints each shelter's staff code. Shelter staff need it to link their account.

For a demo, fill the map with sample reports (open, claimed and rescued around central Delhi):

```bash
REPORTS_TABLE=<ReportsTable output> pnpm --filter backend demo
```

### 3. Frontend on Amplify

1. In the Amplify console, create an app from this GitHub repo. `amplify.yml` handles the monorepo build.
2. Add environment variables:
   - `NEXT_PUBLIC_API_URL` = `ApiUrl`
   - `NEXT_PUBLIC_USER_POOL_ID` = `UserPoolId`
   - `NEXT_PUBLIC_USER_POOL_CLIENT_ID` = `UserPoolClientId`
3. Deploy. Then redeploy the backend with `--parameter-overrides WebOrigin=https://<your-amplify-domain>` to lock CORS to the site.

### 4. Cold night alerts

Volunteers subscribe from the volunteer page and confirm the email from SNS. The threshold is the `ColdThreshold` stack parameter (default 10°C).
