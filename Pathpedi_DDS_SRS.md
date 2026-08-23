# Software Requirements Specification (SRS)
## Pathpedi — Daily Deposit Scheme (DDS) Management System

**Version:** 1.0 (initial build)
**Date:** 23 August 2026
**Status:** Approved for development
**Prepared for:** Pathpedi (credit cooperative society, Maharashtra)

---

## 1. Introduction

### 1.1 Purpose
This document specifies the requirements for a software system to digitize Pathpedi's Daily Deposit Scheme (DDS). The system replaces the physical collection agent with direct digital payment, automated confirmation, and member self-service, while preserving the trust the agent used to provide. It is the single reference for building version 1.0.

### 1.2 Background & problem statement
DDS members deposit a fixed or variable amount daily into their scheme account. Collection currently relies on physical agents who visit members and charge roughly 2–3% of the collection amount. The agent's real value is **trust and proof of payment**, not logistics. The goal is to remove the agent cost by digitizing collection and replacing agent-provided trust with instant receipts and a self-service balance view.

### 1.3 Scope

**In scope (v1.0):**
- Direct UPI collection into Pathpedi's bank account (no payment gateway).
- Member-submitted payment reports (UTR + amount + member ID).
- Admin verification against the bank statement, and confirmation.
- Automated bilingual email receipts on confirmation (via Brevo).
- Manual WhatsApp receipt fallback for members without email.
- Member dashboard: read-only balance, transaction history, tenure/maturity status.
- Admin dashboard: member & credential management, payment confirmation, withdrawal processing, edits with confirmation prompts, audit log.
- Scheme engine: running balance, tenure tracking, configurable interest/penalty rules.
- Withdrawal handling: member request, admin approval and payout.
- Automated database backup (disaster recovery).
- Monthly audit export as CSV (on-demand + month-end auto-email).

**Out of scope (v1.0 — deferred to future versions):**
- Automated WhatsApp via the paid WhatsApp Cloud API.
- SMS notifications.
- Self-service (OTP-based) password reset.
- Automatic payment-to-member matching by parsing bank alerts.
- Payment gateway integration (e.g. Razorpay) and bulk SMS (e.g. Fast2SMS).
- Two-factor authentication for admin.
- Self-service withdrawals (withdrawals are always admin-executed).

### 1.4 Definitions
| Term | Meaning |
|---|---|
| DDS | Daily Deposit Scheme |
| UPI | Unified Payments Interface (India) |
| UTR | Unique Transaction Reference number of a payment |
| MDR | Merchant Discount Rate (fee on a payment; zero for standard UPI P2M) |
| Tenure | How long an account has been active, used for interest/penalty rules |
| BSP | Business Solution Provider (for WhatsApp API) — future only |
| Source of truth | The bank statement/account; the authority for whether a payment occurred |

### 1.5 Intended audience
Developers building v1.0, and Pathpedi administrators/board reviewing the system's behaviour.

---

## 2. Overall Description

### 2.1 User classes
- **Member** — an enrolled DDS account holder. Uses the member dashboard to check their balance and history. Read-only. Cannot self-serve withdrawals.
- **Admin** — Pathpedi staff. Full control: manages members and credentials, confirms payments, processes withdrawals, runs exports. Trusted operator.

### 2.2 Operating environment
- Responsive web application, usable on any device browser (no native app).
- Frontend hosted on Vercel; backend on Render; database on MongoDB Atlas.

### 2.3 Design constraints
- **Zero operational cost at current scale** is a hard constraint for v1.0.
- Target scale: **60–100 members maximum** for v1.0.
- All member-facing data (names, IDs) stored in **English** for simplicity and clean bank reconciliation. (Receipt *wording* may still be bilingual — see FR-24.)
- Paid upgrades are explicitly welcome later as membership grows; v1.0 must not architecturally block them.

### 2.4 Assumptions & dependencies
- Members pay via UPI to Pathpedi's single company bank account.
- An admin manually reconciles reported payments against the bank statement.
- Most members have email; a minority are handled via manual WhatsApp.
- The organization operates under Maharashtra cooperative regulation; audit exports may need to match a prescribed format (see FR-33).

---

## 3. System Architecture & Technology Stack

| Layer | Technology | Tier / Cost | Notes |
|---|---|---|---|
| Frontend | React | Vercel free | Responsive; member + admin apps |
| Backend | Node.js + Express | Render free web service | Kept warm by external pinger |
| Database | MongoDB Atlas | M0 free (512 MB) | No built-in backup on this tier |
| Email | Brevo transactional API | Free (300 emails/day) | HTTPS API, sender = Pathpedi Gmail |
| WhatsApp | WhatsApp Business app | Free | Manual send by admin (fallback only) |
| Keep-alive / scheduler | cron-job.org (or UptimeRobot) | Free | Pings backend; triggers monthly report |
| Backup | `mongodump` / JSON export | Free | Automated, dated, disaster recovery |
| Audit export | CSV generated by backend | Free | On-demand + month-end email |

### 3.1 Critical technical constraints (must-know for the developer)
- **Render free tier blocks outbound SMTP ports (25, 465, 587)** as of Sept 2025. Do **not** use Nodemailer/Gmail SMTP — it will fail silently in production. Email **must** be sent via Brevo's HTTPS API (port 443).
- **Render's free filesystem is ephemeral** — files written to disk are lost on restart/spin-down. Backups and CSV exports must be **generated in memory and streamed/sent out**, never saved to the server disk.
- **Render free services spin down after 15 min idle** (~30–60s cold start). Mitigated by the pinger hitting the backend every ~10 minutes.
- **CSV + Excel quirks:** format long numeric fields (UTR, member ID) as text so Excel doesn't convert them to scientific notation or strip leading zeros. Save CSV as UTF-8 with BOM.

### 3.2 Upgrade path (future, when scale justifies)
- Render Starter (~$7/mo) → removes cold starts, no pinger needed.
- MongoDB Flex tier (~$8–30/mo) → managed backups, point-in-time recovery.
- WhatsApp Cloud API → automated WhatsApp receipts (per-message cost).
- Each is a configuration change, not a rewrite.

---

## 4. Workflow Diagrams

### 4.1 System architecture
```mermaid
flowchart LR
    subgraph Client
      M["Member browser<br/>React / Vercel"]
      AD["Admin browser<br/>React / Vercel"]
    end
    subgraph Backend
      API["Express API<br/>Render free + pinger"]
    end
    DB[("MongoDB Atlas M0")]
    subgraph External
      BR["Brevo email API"]
      WA["WhatsApp Business app<br/>(manual)"]
    end
    CRON["cron-job.org<br/>pinger + monthly report"]

    M -->|"login, view balance"| API
    AD -->|"confirm, manage, export"| API
    API --> DB
    API -->|"receipts"| BR
    BR --> M
    AD -.->|"manual fallback"| WA
    CRON -->|"keep-alive + trigger"| API
```

### 4.2 Deposit → confirmation → receipt (the daily loop)
```mermaid
flowchart TD
    A["Member pays deposit<br/>UPI QR to bank account"] --> B["Member reports payment<br/>UTR, amount, member ID"]
    B --> C{"Admin verifies<br/>against bank statement"}
    C -->|"not matched"| D["Flag & contact member"]
    C -->|"matched"| E["Confirm & update<br/>balance, ledger, audit log"]
    E --> F["Send bilingual receipt<br/>via Brevo email"]
    F --> G["Member views dashboard<br/>balance, history"]
    E -.->|"no email on file"| H["Admin sends receipt<br/>manual WhatsApp"]
```

### 4.3 Withdrawal flow
```mermaid
flowchart TD
    A["Member requests withdrawal<br/>(request only)"] --> B["Admin reviews request<br/>checks account tenure"]
    B --> C["Apply tenure rule<br/>-5% / 0% / +3% / +6%"]
    C --> D["Execute payout & update<br/>ledger, audit, receipt"]
    D --> E["Member sees new balance"]
```

---

## 5. Scheme Business Rules

### 5.1 Interest & penalty slabs
Applied to the **withdrawn amount**, based on account tenure at withdrawal. All values are stored in the `config` collection and editable without code changes.

| Tenure at withdrawal | Rule | Rate |
|---|---|---|
| Under 6 months | Penalty | −5% |
| 6 to 9 months | None (allowed, no penalty, no interest) | 0% |
| 9 to 12 months | Interest (pro-rata) | +3% |
| 12 months and over | Interest | +6% |

- Base reference rate: **6% per annum**.
- Rates are pro-rata based on the exact tenure.
- The 0% band (6–9 months) is a configurable default.

### 5.2 Balance
- Every member has a running balance = sum of confirmed deposits − withdrawals ± interest/penalty adjustments.
- Stored on the member record for fast reads, but must always be reconcilable from the transaction ledger. A recompute/verify routine must exist.

---

## 6. Functional Requirements

### 6.1 Authentication & sessions
- **FR-1** Members log in with an admin-issued **username and password**.
- **FR-2** Passwords are stored **hashed** (never plaintext).
- **FR-3** On first login, a member is **forced to change** the temporary password.
- **FR-4** Forgot-password is handled **manually by the admin**: after verifying the member's identity by a fixed rule (in person or shared-secret details, never an unverified phone call), the admin reissues a temporary password.
- **FR-5** Admins log in with a strong password (10–12 characters minimum).
- **FR-6** After ~5 failed login attempts, the account is temporarily locked (configurable).
- **FR-7** Admin capabilities are gated **server-side** by the admin login — a non-guessable admin URL is not, by itself, the access control.
- **FR-8** Sessions auto-expire after ~15 minutes of inactivity (configurable); a visible Logout button is always available.

### 6.2 Member dashboard (read-only)
- **FR-9** Displays current balance and relevant account details.
- **FR-10** Displays past transaction history (deposits and withdrawals).
- **FR-11** Displays tenure and maturity status (e.g. "4 months in; withdraw now = −5%; hold to month 12 = +6%").
- **FR-12** The member view is strictly read-only; no member can edit any record.
- **FR-13** A member can view only their own account (matched to their login), never another member's.

### 6.3 Payment reporting & confirmation
- **FR-14** A member (or admin on their behalf) can submit a payment report: member ID, amount, and UTR. (Screenshot upload is out of scope for v1.0.)
- **FR-15** Submitted reports enter a "pending" state for admin review.
- **FR-16** The admin verifies each report against the bank statement (source of truth) and either confirms or flags it.
- **FR-17** On confirmation, the system records the deposit, updates the member balance, and writes an audit-log entry (who confirmed, when) — as a single logical operation.
- **FR-18** Unmatched/flagged reports are not credited and are surfaced to the admin for follow-up.

### 6.4 Admin management
- **FR-19** Admin can create, update, and delete members and their login credentials (full credential lifecycle).
- **FR-20** Admin can record and edit deposits and withdrawals.
- **FR-21** Any change to a member's financial data triggers a confirmation prompt that **states the specific change** (e.g. "Change Ramesh's balance ₹4,200 → ₹4,700?").
- **FR-22** Admin has full visibility of all members and transactions.

### 6.5 Notifications
- **FR-23** On payment confirmation, the system automatically sends a receipt via the **Brevo HTTPS API** to the member's registered email, within seconds, as part of the confirm operation.
- **FR-24** Receipts are **bilingual (English + Hindi)** in wording. (Stored member data remains English.)
- **FR-25** The email send is **decoupled from the database write**: the deposit record must persist even if the email fails. Failed sends are logged and flagged on the entry for retry.
- **FR-26** If a member has no email on file, Brevo is skipped and the entry is flagged so the admin sends the receipt manually via the WhatsApp Business app.
- **FR-27** SMS notifications are not implemented in v1.0.

### 6.6 Withdrawals
- **FR-28** A member can **request** a withdrawal; withdrawals are never self-service.
- **FR-29** The admin reviews the request, and the system computes the applicable penalty/interest from the tenure slabs (Section 5.1).
- **FR-30** The admin approves and executes the payout; the system updates the ledger, writes an audit entry, and issues a receipt.

### 6.7 Backups & audit export
- **FR-31** The system produces an **automated, dated backup** (JSON / `mongodump`) for disaster recovery, generated in memory / streamed (not written to Render disk).
- **FR-32** The system produces a **monthly audit export in CSV**: available on-demand (admin selects a month and downloads) and auto-emailed at month-end via Brevo (triggered by the scheduler).
- **FR-33** The audit CSV columns: date, member ID, member name, amount, UTR, type (deposit/withdrawal), resulting balance, confirmed-by, timestamp. If the auditor/registrar prescribes a format, match it.
- **FR-34** CSV is UTF-8 with BOM; UTR and member ID are written as text to avoid Excel mangling.

### 6.8 Audit log
- **FR-35** Every credential change and every financial edit is recorded with timestamp, actor, target, and before/after values.

---

## 7. Non-Functional Requirements

- **NFR-1 (Cost):** v1.0 runs at zero operating cost on the specified free tiers.
- **NFR-2 (Scale):** Supports 60–100 members with comfortable headroom on every free tier.
- **NFR-3 (Security):** Hashed passwords; server-side authorization; login lockout; short session timeout; HTTPS throughout; secrets (Brevo API key, DB URI) stored as environment variables, never in code or frontend.
- **NFR-4 (Reliability):** Automated backups are mandatory and must not be skipped at any scale.
- **NFR-5 (Performance):** Cold-start latency is mitigated by the keep-alive pinger; a balance check should load promptly under normal (warm) conditions.
- **NFR-6 (Usability):** Responsive across devices; bilingual receipts for accessibility.
- **NFR-7 (Maintainability):** The operator (admin) is responsible for monitoring backups, deploys, and uptime; the system should surface failures (e.g. unsent receipts) clearly.
- **NFR-8 (Data integrity):** Member balance must always be reconcilable from the transaction ledger.

---

## 8. Data Model (MongoDB collections)

### 8.1 `members`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| memberId | String | Unique, human-readable (e.g. M001) |
| name | String | English |
| email | String | Registered; used for receipts & dashboard; may be empty |
| phone | String | For manual WhatsApp fallback |
| username | String | Unique login |
| passwordHash | String | Hashed |
| mustChangePassword | Boolean | True after admin (re)issues a temp password |
| schemeStartDate | Date | Basis for tenure calculation |
| currentBalance | Number | Maintained; reconcilable from ledger |
| status | String | active / inactive |
| createdAt, updatedAt | Date | |

### 8.2 `deposits`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| memberId | String | Reference |
| amount | Number | |
| utr | String | Payment reference |
| depositDate | Date | |
| confirmedBy | String | Admin username |
| confirmedAt | Date | |
| receiptSent | Boolean | |
| receiptChannel | String | email / whatsapp / none |
| createdAt | Date | |

### 8.3 `withdrawals`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| memberId | String | Reference |
| requestedAmount | Number | |
| requestedAt | Date | |
| status | String | requested / approved / rejected / paid |
| tenureMonths | Number | At time of withdrawal |
| ruleApplied | String | penalty / interest / none |
| adjustmentPercent | Number | e.g. −5, 0, 3, 6 |
| adjustmentAmount | Number | Computed |
| netPayout | Number | |
| approvedBy | String | |
| approvedAt, paidAt | Date | |
| receiptSent | Boolean | |
| notes | String | |

### 8.4 `config` (single document)
| Field | Type | Notes |
|---|---|---|
| baseAnnualInterestRate | Number | 6 |
| slabs | Array | e.g. `[{minMonths:0,maxMonths:6,type:"penalty",percent:5}, {minMonths:6,maxMonths:9,type:"none",percent:0}, {minMonths:9,maxMonths:12,type:"interest",percent:3}, {minMonths:12,maxMonths:null,type:"interest",percent:6}]` |
| sessionTimeoutMinutes | Number | 15 |
| adminLockoutAttempts | Number | 5 |
| updatedBy, updatedAt | | |

### 8.5 `adminUsers`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| username | String | |
| passwordHash | String | |
| failedLoginAttempts | Number | |
| lockedUntil | Date | |
| createdAt | Date | |

### 8.6 `auditLog`
| Field | Type | Notes |
|---|---|---|
| _id | ObjectId | |
| timestamp | Date | |
| actor | String | Admin username |
| action | String | e.g. credential.create, deposit.confirm, member.balance.edit, withdrawal.approve |
| targetMemberId | String | |
| before | Mixed | Prior value (for edits) |
| after | Mixed | New value |
| details | String | Optional context |

---

## 9. Future Roadmap
- OTP-based self-service password reset.
- Automated WhatsApp receipts via WhatsApp Cloud API (paid, per-message).
- SMS notifications (paid) at larger scale.
- Automatic payment-to-member matching (parse bank credit alerts; VPA→member map).
- Payment gateway (Razorpay) + bulk SMS (Fast2SMS) when scaling to thousands.
- Admin two-factor authentication.
- Optional Google login alongside username/password for members with Gmail.
- Excel (.xlsx) audit export in addition to CSV, if the auditor prefers it.

---

## 10. First Development Steps
1. Stand up the MongoDB Atlas M0 cluster and define the collections in Section 8.
2. Build the Express backend skeleton on Render with the keep-alive pinger and environment variables.
3. Implement authentication (member + admin) per Section 6.1.
4. Implement the payment-report → admin-confirm → balance-update → audit flow (FR-14 to FR-18, FR-35).
5. Wire the Brevo receipt into the confirm endpoint (FR-23 to FR-26).
6. Build the member dashboard (FR-9 to FR-13) and the admin dashboard (FR-19 to FR-22).
7. Implement the withdrawal flow and the scheme engine (Section 5, FR-28 to FR-30).
8. Implement backups (FR-31) and the CSV audit export (FR-32 to FR-34).

---

*End of SRS v1.0*
