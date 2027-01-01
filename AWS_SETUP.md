# CloudVault — AWS Setup & S3 Lifecycle Configuration Guide

This guide walks you through connecting **CloudVault** to your own Amazon S3 bucket in the **`ap-south-1` (Mumbai)** region using least-privilege permissions and real **S3 Lifecycle Rules**.

> **Important:** Do not share or commit your AWS Access Key ID or Secret Access Key. CloudVault uses the AWS SDK v3 default credential provider chain and never puts AWS keys in frontend code.

---

## 1. Configure AWS CLI Credentials

1. Install AWS CLI v2 if not already installed (`aws --version`).
2. Run:
   ```bash
   aws configure
   ```
3. Enter your IAM user credentials and set:
   - **Default region name:** `ap-south-1`
   - **Default output format:** `json`
4. Verify your identity:
   ```bash
   aws sts get-caller-identity
   ```

---

## 2. Create an S3 Bucket (`ap-south-1`)

### Option A: AWS Management Console
1. Open **Amazon S3** in the AWS Console.
2. Click **Create bucket**.
3. Set **Bucket name** (must be globally unique, e.g., `cloudvault-storage-yourname-2026`).
4. Set **AWS Region** to **Asia Pacific (Mumbai) `ap-south-1`**.
5. Keep **Block all public access** **ENABLED** (recommended for security).
6. Click **Create bucket**.

### Option B: AWS CLI
```bash
aws s3api create-bucket \
  --bucket your-cloudvault-bucket-name \
  --region ap-south-1 \
  --create-bucket-configuration LocationConstraint=ap-south-1
```

Ensure public access remains blocked:
```bash
aws s3api put-public-access-block \
  --bucket your-cloudvault-bucket-name \
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
```

---

## 3. Configure Bucket Encryption

New S3 buckets use SSE-S3 (AES-256) by default, and CloudVault also sends `ServerSideEncryption: 'AES256'` on uploads. To explicitly verify or enforce default encryption:

1. Open your bucket in the **S3 Console** → **Properties** tab.
2. Under **Default encryption**, ensure **Server-side encryption with Amazon S3 managed keys (SSE-S3)** is enabled.

---

## 4. Configure CORS (Only If Using Direct Browser Uploads)

CloudVault streams uploads and downloads securely through the Express backend, so S3 CORS is **not required** for normal operation.

If you later add direct browser-to-S3 presigned uploads, go to **Bucket → Permissions → Cross-origin resource sharing (CORS)** and add:

```json
[
  {
    "AllowedHeaders": ["*"],
    "AllowedMethods": ["GET", "PUT", "POST", "HEAD"],
    "AllowedOrigins": ["http://localhost:5174"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3000
  }
]
```

---

## 5. Set Up Least-Privilege IAM Permissions

Attach an IAM policy like the one below to your IAM user/role (replace `your-cloudvault-bucket-name` with your real bucket name):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CloudVaultListBucket",
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetLifecycleConfiguration",
        "s3:PutLifecycleConfiguration"
      ],
      "Resource": "arn:aws:s3:::your-cloudvault-bucket-name"
    },
    {
      "Sid": "CloudVaultObjectOperations",
      "Effect": "Allow",
      "Action": [
        "s3:PutObject",
        "s3:GetObject",
        "s3:DeleteObject",
        "s3:RestoreObject"
      ],
      "Resource": "arn:aws:s3:::your-cloudvault-bucket-name/uploads/*"
    }
  ]
}
```

---

## 6. Configure S3 Lifecycle Rules (Core Feature)

CloudVault relies on **real AWS S3 Lifecycle Rules** to automatically transition older files from **S3 Standard** to **S3 Glacier Flexible Retrieval** (`GLACIER`).

### Why `ObjectSizeGreaterThan: 131072` (128 KB) is included
Under AWS S3 lifecycle rules, objects smaller than **128 KB** are not eligible for cost-effective transition (S3 skips transitioning <128 KB objects or incurs metadata overhead that can make Glacier cost more than Standard). Filtering for objects `> 131,072` bytes avoids transitioning ineligible tiny files.

### Option A: Configure via AWS Management Console (Step-by-Step)
1. Open your bucket in the **Amazon S3 Console**.
2. Click the **Management** tab.
3. Under **Lifecycle rules**, click **Create lifecycle rule**.
4. **Lifecycle rule name:** `CloudVault-Archive-Standard-To-Glacier-90d`
5. **Choose a rule scope:** Select **Limit the scope of this rule using one or more filters**.
   - **Prefix:** `uploads/`
   - **Object size → Minimum object size:** `131072` bytes (128 KB)
6. **Lifecycle rule actions:** Check **Transition current versions of objects between storage classes**.
7. Under **Transition current versions of objects between storage classes**:
   - **Storage class transition:** Select **Glacier Flexible Retrieval (formerly Glacier)**
   - **Days after object creation:** `90` (you can adjust this age threshold as needed)
8. **Do NOT check** any **Expire current versions of objects** options — CloudVault never automatically deletes your files.
9. Review the summary and click **Create rule**.

### Option B: Configure via AWS CLI Using `lifecycle.json`
From the `cloudvault/` project root:

```bash
aws s3api put-bucket-lifecycle-configuration \
  --bucket your-cloudvault-bucket-name \
  --lifecycle-configuration file://lifecycle.json
```

Verify the rule is active:
```bash
aws s3api get-bucket-lifecycle-configuration \
  --bucket your-cloudvault-bucket-name
```

> **Note on Asynchronous Transitions:** AWS S3 evaluates lifecycle rules asynchronously once per day (around midnight UTC). A newly uploaded file remains in **S3 Standard** (`STANDARD`) until it reaches the configured age (e.g., 90 days) and S3 runs its lifecycle sweep. CloudVault always displays the **actual `StorageClass` returned by S3**.

---

## 7. Connect CloudVault to Your Bucket

1. Copy `.env.example` to `.env` inside `cloudvault/backend/`:
   ```bash
   cp .env.example backend/.env
   ```
   *(On Windows PowerShell: `Copy-Item .env.example backend\.env`)*
2. Edit `backend/.env` and set your real bucket name:
   ```env
   AWS_REGION=ap-south-1
   S3_BUCKET_NAME=your-cloudvault-bucket-name
   S3_UPLOAD_PREFIX=uploads/
   ```
3. You can also edit the bucket name, region, age threshold, and estimated prices directly on the **Settings** page in the CloudVault UI.

---

## 8. Run CloudVault Locally

Install dependencies (from `cloudvault/`):
```bash
npm run install:all
```

Start the backend (port `5050`) and frontend (port `5174`) in two terminals:

**Terminal 1 — Backend:**
```bash
npm run dev:backend
```

**Terminal 2 — Frontend:**
```bash
npm run dev:frontend
```

Open **http://localhost:5174** in your browser.
