# CloudVault — Intelligent Cloud Storage Management System

**Group 6 — Cloud Computing Mini Project**  
Topic: *Intelligent Cloud Storage Management (S3 Standard + S3 Glacier Flexible Retrieval + S3 Lifecycle Rules)*

CloudVault is a full-stack cloud storage management dashboard connected directly to **Amazon S3** (`ap-south-1` Mumbai). It lets users upload objects to **S3 Standard**, track downloads and access frequency, classify files into **Frequently Accessed**, **Active**, **Inactive**, and **Archive-Eligible** tiers, inspect live **AWS S3 Lifecycle Rules**, and estimate monthly storage cost savings.

---

## Project Deliverables in This Repository

- **Frontend (`frontend/`)**: React 18, Vite, Tailwind CSS, Lucide React, Recharts (`http://localhost:5174`)
- **Backend (`backend/`)**: Node.js, Express.js, Multer, AWS SDK v3 (`http://localhost:5050`)
- **Lifecycle Config**: [`lifecycle.json`](./lifecycle.json) (90-day `STANDARD` → `GLACIER` transition for `uploads/`, `> 128 KB`, no expiration)
- **AWS Guide**: [`AWS_SETUP.md`](./AWS_SETUP.md)
- **Project Report**: [`CloudVault_Project_Report.docx`](./CloudVault_Project_Report.docx) (ready-to-edit academic `.docx` report — add team names, USNs, guide name, and screenshots)

---

## Architecture Overview

```
React + Vite + Tailwind + Recharts (http://localhost:5174)
                  │  REST API (/api/*)
                  ▼
Node.js + Express Backend (http://localhost:5050)
   ├── AWS SDK v3 (@aws-sdk/client-s3) ──► Amazon S3 Bucket (ap-south-1)
   │                                           ├── S3 Standard (new uploads)
   │                                           └── S3 Glacier Flexible Retrieval (via Lifecycle Rule)
   └── Local JSON Store (backend/data/) ──► Download counts, last accessed, settings
```

### Key Design Principles
- **Real S3 Storage Classes:** CloudVault displays the actual `StorageClass` returned by AWS S3 (`STANDARD`, `GLACIER`, etc.) rather than faking transitions.
- **Asynchronous Lifecycle Automation:** Automatic transition from S3 Standard to S3 Glacier Flexible Retrieval after 90 days (configurable) is executed by **AWS S3 Lifecycle Rules**, never instantaneously by frontend/backend hacks.
- **Never Auto-Deletes Files:** `lifecycle.json` contains no expiration rule so objects are never automatically deleted.
- **Secure Credentials:** Uses the AWS SDK v3 default credential provider chain (`aws configure`). No AWS keys are stored in frontend code or committed to Git.
- **Offline Presentation Backup:** Includes an optional, clearly labelled **Demonstration Mode (Sample Data)** toggle in Settings to preview sample Standard + Glacier data without faking real AWS transitions.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Multer, AWS SDK for JavaScript v3 (`@aws-sdk/client-s3`)
- **Cloud:** Amazon S3 Standard, Amazon S3 Glacier Flexible Retrieval, S3 Lifecycle Rules
- **Metadata Store:** Local JSON (`backend/data/metadata.json` and `backend/data/settings.json`)

---

## Intelligent Rule-Based Classification

| Classification | Rule | Recommended Action |
|---|---|---|
| **Frequently Accessed** | Downloaded `>= 3` times within the recent 14-day window | Keep in **S3 Standard** for fast, low-cost retrieval |
| **Active** | Recently uploaded or accessed within the inactive threshold | Keep in **S3 Standard** |
| **Inactive** | Not accessed for `>= 30` days (configurable) | Monitor for upcoming archival |
| **Archive Eligible** | Age `>= 90` days (configurable) and still in `STANDARD` | Target **S3 Glacier Flexible Retrieval** via Lifecycle Rule |

---

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/upload` | Upload a file to S3 Standard (`uploads/<filename>`) |
| `GET` | `/api/files` | List bucket objects with actual S3 class, downloads, and classification |
| `GET` | `/api/download/:key` | Stream file from S3, block un-restored Glacier objects (`409`), and update download count |
| `DELETE` | `/api/files/:key` | Verify object existence in bucket and delete from S3 |
| `GET` | `/api/analytics` | Return dashboard metrics, chart data, lifecycle status, and cost estimates |
| `GET` | `/api/settings` | Fetch threshold, pricing estimate, and bucket settings |
| `PUT` | `/api/settings` | Update archiving threshold, estimated prices, region, bucket, or Demo Mode |

---

## Quick Start (Running Locally)

1. Complete the AWS setup in [`AWS_SETUP.md`](./AWS_SETUP.md) (configure `aws configure` in `ap-south-1`, create a private bucket, and apply `lifecycle.json`).
2. Install dependencies:
   ```powershell
   npm run install:all
   ```
3. Configure `backend/.env` from `.env.example`:
   ```env
   AWS_REGION=ap-south-1
   S3_BUCKET_NAME=your-cloudvault-bucket-name
   S3_UPLOAD_PREFIX=uploads/
   PORT=5050
   FRONTEND_ORIGIN=http://localhost:5174
   ```
4. Start backend and frontend in two terminals:
   ```powershell
   npm run dev:backend
   ```
   ```powershell
   npm run dev:frontend
   ```
5. Open **http://localhost:5174**.

---

## Deploy on Render (Single Web Service)

CloudVault includes [`render.yaml`](./render.yaml) and production static file serving in `backend/src/server.js`, so Express serves both `/api/*` and the built React dashboard from one Render Web Service:

1. Push your latest code to GitHub (`Finey10/CloudVault`).
2. In **Render Dashboard**, click **New + → Web Service** and connect your `CloudVault` GitHub repository.
3. Use these settings:
   - **Runtime:** `Node`
   - **Build Command:** `npm run build:render`
   - **Start Command:** `npm start`
4. Add these **Environment Variables** in Render (never commit secrets to Git):
   - `AWS_REGION` = `ap-south-1`
   - `S3_BUCKET_NAME` = `cloudvault-storage-fin`
   - `S3_UPLOAD_PREFIX` = `uploads/`
   - `AWS_ACCESS_KEY_ID` = *(use a fresh IAM key with least-privilege S3 permissions)*
   - `AWS_SECRET_ACCESS_KEY` = *(matching secret key)*
5. Click **Create Web Service** and open your `https://<your-service>.onrender.com` URL.

> **Note:** Render's free tier sleeps after ~15 minutes of inactivity and uses an ephemeral filesystem, so `backend/data/metadata.json` (download counts) resets when the container restarts.

---

## How to Demo This Project (For Team & Viva)

### Part A — Live AWS S3 Demo (Recommended First)
1. **Show Overview (`01 OVERVIEW`):** Point out the top-right status (`AWS // ap-south-1`) and your live bucket name in the sidebar.
2. **Upload a File (`Upload to S3`):** Upload a test file (> 128 KB, e.g., a PDF or image). Show in the AWS S3 Console (`uploads/` folder) that the real object appeared in **S3 Standard** (`STANDARD`).
3. **Track Access (`02 FILE MANAGER`):** Click **Get** to download the file 3 times. Show **Downloads** incrementing (`0 → 3`), **Last Accessed** updating, and the classification badge changing from **Active** to **Frequently Accessed**.
4. **Show Live Lifecycle Rule (`03 STORAGE LIFECYCLE`):** Point out the `LIFECYCLE RULE ACTIVE` indicator, then open **AWS S3 Console → Your Bucket → Management → Lifecycle rules** to show the actual `CloudVault-Archive-Standard-To-Glacier-90d` rule (`Prefix: uploads/`, `Minimum size: 128 KB`, `90 days → Glacier Flexible Retrieval`, no auto-deletion).
5. **Show Analytics (`04 ANALYTICS`):** Show Chart 01 (Storage Distribution), Chart 02 (Standard vs Glacier Usage), Chart 03 (Estimated Monthly Cost Comparison), and Chart 04 (File Access Statistics populated by your downloads).
6. **Test Delete:** Delete a temporary test file from File Manager, confirm deletion in the modal, and show it was removed from the AWS S3 Console.

### Part B — Glacier & Multi-GB Savings Demo (Sample Dataset)
Because AWS S3 takes 90 days to automatically move a newly uploaded file into Glacier, use the built-in **Demonstration Mode** to show how aged + archived data looks:
1. Open **05 Settings**, turn on **Demonstration Mode (Sample Data Only)**, and click **Save Configuration**.
2. Open **01 Overview** and **03 Storage Lifecycle** to show sample objects across **Frequently Accessed**, **Inactive**, **Archive-Eligible (> 90 days)**, and **Archived (`S3_GLACIER`)**.
3. In **02 File Manager**, try clicking **Get** on a `S3_GLACIER` file — CloudVault blocks direct download (`HTTP 409`) and explains that AWS S3 requires an asynchronous **Glacier Restore (`RestoreObject`)** first.
4. Open **04 Analytics** to show the multi-GB **Estimated Monthly Cost Comparison** (`All in Standard` vs `Current S3 Mix` vs `After Lifecycle`).
5. Turn **Demonstration Mode** back **OFF** when returning to your live AWS S3 bucket.

---

## Common Viva Questions & Answers

- **Why didn't my newly uploaded file move to Glacier immediately?**  
  AWS S3 Lifecycle transitions run asynchronously once per day (UTC) after an object reaches the configured age (`90` days). CloudVault always shows the real `StorageClass` returned by S3 rather than faking transitions.
- **Why does `lifecycle.json` include `ObjectSizeGreaterThan: 131072` (128 KB)?**  
  AWS S3 excludes/discourages transitioning tiny objects under 128 KB to Glacier because per-object metadata overhead can cost more than S3 Standard.
- **How do you download a file once it is in S3 Glacier Flexible Retrieval?**  
  You initiate an S3 `RestoreObject` request (Expedited: 1–5 min, Standard: 3–5 hrs, or Bulk: 5–12 hrs) to create a temporary readable copy before downloading.
- **Where are AWS credentials stored?**  
  In the local AWS CLI credential chain (`~/.aws/credentials`), read only by the Node.js backend via AWS SDK v3 — never in React/frontend code or Git.

---

## Disclaimer
Cost figures displayed in CloudVault are **estimates** computed from configurable per-GB rates in Settings. Actual AWS S3 bills vary by region, PUT/GET/LIST request volume, minimum storage duration charges (90 days for Glacier Flexible Retrieval), and retrieval fees.
