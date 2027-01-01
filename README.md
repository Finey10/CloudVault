# CloudVault — Intelligent Cloud Storage Management System

**Group 6 — Cloud Computing Mini Project**  
Topic: *Intelligent Cloud Storage Management (S3 Standard + S3 Glacier Flexible Retrieval + S3 Lifecycle Rules)*

CloudVault is a clean, beginner-friendly full-stack SaaS dashboard connected to **Amazon S3** (`ap-south-1` Mumbai). It helps users upload objects to **S3 Standard**, track file downloads and access frequency, classify objects into **Frequently Accessed**, **Active**, **Inactive**, and **Archive Eligible** tiers, monitor **AWS S3 Lifecycle Rules**, and estimate monthly storage cost savings.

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
- **Real S3 Storage Classes:** CloudVault always shows the actual `StorageClass` returned by AWS S3 (`STANDARD`, `GLACIER`, etc.) rather than faking transitions.
- **Asynchronous Lifecycle Automation:** Automatic movement from S3 Standard to S3 Glacier Flexible Retrieval after 90 days (configurable) is executed by **AWS S3 Lifecycle Rules** (`lifecycle.json`), never instantaneously by frontend/backend hacks.
- **Never Auto-Deletes Files:** The lifecycle configuration only transitions objects to Glacier and never expires/deletes data.
- **Secure Credentials:** Uses the AWS SDK v3 default credential provider chain (`aws configure`). No AWS secret keys are ever stored in frontend code.
- **Offline Presentation Backup:** Includes an optional, clearly labelled **Demonstration Mode (Sample Data)** toggle in Settings so you can inspect sample Standard + Glacier analytics when presenting offline.

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide React, Recharts
- **Backend:** Node.js, Express.js, Multer, AWS SDK for JavaScript v3 (`@aws-sdk/client-s3`)
- **Cloud:** Amazon S3 Standard, Amazon S3 Glacier Flexible Retrieval, S3 Lifecycle Rules
- **Metadata Store:** Lightweight local JSON (`backend/data/metadata.json` and `backend/data/settings.json`)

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
| `GET` | `/api/download/:key` | Stream file from S3 and increment download count + timestamp |
| `DELETE` | `/api/files/:key` | Verify object ownership in bucket and delete from S3 |
| `GET` | `/api/analytics` | Return dashboard metrics, charts data, lifecycle status, and cost estimates |
| `GET` | `/api/settings` | Fetch threshold, pricing estimate, and bucket settings |
| `PUT` | `/api/settings` | Update archiving threshold, estimated prices, region, bucket, or Demo Mode |

---

## Quick Start

1. Complete the AWS steps in [AWS_SETUP.md](./AWS_SETUP.md).
2. Install dependencies:
   ```bash
   npm run install:all
   ```
3. Configure `backend/.env` from `.env.example`:
   ```env
   AWS_REGION=ap-south-1
   S3_BUCKET_NAME=your-cloudvault-bucket-name
   S3_UPLOAD_PREFIX=uploads/
   ```
4. Run backend and frontend:
   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```
5. Open **http://localhost:5174**.

---

## College Presentation / Viva Demonstration Workflow

1. **Open CloudVault** at `http://localhost:5174` and review the **Overview** cards.
2. **Upload a file** using the **Upload to S3 Standard** button.
3. Show in the **File Manager** that AWS S3 returns `S3 Standard` (`STANDARD`) as the actual storage class.
4. **Download the file** 3 times and refresh — demonstrate that download count, `Last Accessed`, and classification update to **Frequently Accessed**.
5. Open **Storage Management** to show **Frequently Accessed**, **Inactive**, and **Archive-Eligible** classifications alongside the configured **S3 Lifecycle Policy**.
6. Explain the **Lifecycle Rule** in `lifecycle.json` (transitions `uploads/` objects `> 128 KB` from `STANDARD` to `GLACIER` at 90 days, with zero auto-expiration).
7. Open the **AWS S3 Console → Management → Lifecycle rules** to show the live rule configured on the bucket.
8. Show an object whose S3 storage class is `GLACIER` (if available in your bucket, or switch on the clearly labelled **Demonstration Mode** in Settings to display sample Standard + Glacier data).
9. Explain **Glacier Restoration**: Glacier objects cannot be downloaded directly until an S3 `RestoreObject` request creates a temporary copy (Expedited / Standard / Bulk retrieval).
10. Open **Analytics** to show Storage Distribution, Standard vs. Glacier Usage, **Estimated Monthly Cost Comparison**, and File Access Statistics.

---

## Disclaimer
Cost figures displayed in CloudVault are **estimates** computed from configurable per-GB rates in Settings. Actual AWS S3 bills vary by region, PUT/GET/LIST request volume, minimum storage duration charges (90 days for Glacier Flexible Retrieval), and retrieval fees.
