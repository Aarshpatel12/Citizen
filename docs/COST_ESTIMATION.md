# CivicConnect - Firebase & AI Cost Estimation

This document provides a breakdown of the estimated costs per user for the CivicConnect portal based on current Google Cloud and Firebase pricing.

## 1. Firebase Spark Plan (Free Tier)
For a small-to-medium district portal, you may stay entirely within the free tier:
- **Authentication**: Unlimited users (Email/Password).
- **Cloud Firestore**: 1 GiB storage, 50k reads/day, 20k writes/day.
- **Cloud Storage**: 5 GiB storage, 1 GB download/day.
- **Hosting**: 10 GB storage, 10 GB bandwidth/month.

---

## 2. Estimated Cost Per "Active Citizen"
*Assumptions: 1 user lodges 1 grievance per month, with 1 photo (2MB), 1 short video (10MB), and checks their status 10 times.*

### Data Storage (Cloud Storage)
- **Calculation**: 12 MB of media per user.
- **Cost**: ~$0.02 per GB.
- **Per User**: **$0.00024 / month**.

### Database (Firestore)
- **Calculation**: 1 Write (Submission), 50 Reads (Tracking), 1 Update (Resolution).
- **Cost**: $0.06 per 100k writes / $0.03 per 100k reads.
- **Per User**: **$0.00002 / month** (Negligible).

### Generative AI (Genkit / Gemini 1.5 Flash)
- **Calculation**: ~1000 tokens for Triage and Categorization.
- **Cost**: $0.075 per 1 million input tokens.
- **Per User**: **$0.000075 / request**.

---

## 3. Summary of Monthly Cost
| Metric | 100 Users | 1,000 Users | 10,000 Users |
| :--- | :--- | :--- | :--- |
| **Storage (12MB/user)** | $0.00 (Free) | $1.26 | $21.60 |
| **Firestore Ops** | $0.00 (Free) | $0.00 (Free) | ~$1.50 |
| **AI (1 req/user)** | ~$0.01 | ~$0.08 | ~$0.80 |
| **TOTAL** | **$0.00** | **~$1.34** | **~$23.90** |

*Note: Prices are estimates and vary by region. Data egress (users downloading/viewing videos) is the primary driver of cost at scale ($0.12/GB).*
