# FLOWDESK — Customer Support & Helpdesk Platform

FLOWDESK is a full-stack customer support and helpdesk platform built with React, TypeScript, Tailwind CSS, Express.js, Firebase Authentication, Cloud Firestore, and Recharts.

---

## Core Capabilities

### Role-Based Access Control
- **Administrator**: Manage tickets across all queues, assign and escalate issues, delete records, configure categories and SLA targets, manage support agents, and monitor real-time analytics.
- **Support Agent**: Triage assigned and unassigned tickets, transition lifecycle states, change priority, post public customer replies or internal staff-only notes, upload attachments, and review queue metrics.
- **Customer**: Sign in with email/password or Google, create tickets with file attachments, track live status updates, reply to agents, and close resolved requests.

### Ticket Management & Audit Trail
- **Lifecycle Statuses**: `Open`, `In Progress`, `Waiting for Customer`, `Resolved`, `Closed`.
- **Priorities**: `Low`, `Medium`, `High`, `Urgent`.
- **Audit History**: Immutable transition log recording actor identity, role, action type, and timestamp.
- **Real-Time Sync**: Firestore `onSnapshot` listeners push ticket updates without requiring manual refreshes.

### Analytics & Reporting
- Derived directly from stored ticket records via `/api/analytics` and Recharts visualizations:
  - Total volume, active queue, resolved count, average resolution time, and SLA compliance rate.
  - 7-day created vs. resolved trend area chart.
  - Priority distribution donut chart and category breakdown bar chart.
  - Agent active and resolved workload breakdown.

### File Attachments
- Multipart upload validation via Multer supporting PNG, JPEG, WebP, GIF, PDF, and plain text files up to 10 MB, with signed download URLs served from `/api/upload/file/:fileId`.

---

## Project Structure

```text
flowdesk/
├── src/
│   ├── components/          # UI views and modals
│   ├── context/             # Authentication & role state
│   ├── lib/                 # Firebase initialization & API client
│   └── types/               # Shared TypeScript interfaces
├── server/
│   ├── middleware/          # Authentication & RBAC middleware
│   ├── routes/              # Tickets, analytics, upload, and health endpoints
│   ├── config.ts            # Runtime configuration
│   └── logger.ts            # Structured request logging
├── server.ts                # Express server & Vite middleware entry point
├── firebase-blueprint.json  # Firestore schema definitions
├── firestore.rules          # Firestore security rules
└── package.json
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- Configured Firebase project (`firebase-applet-config.json` in project root)

### Scripts
- `npm run dev` — Start the Express + Vite development server on port 3000
- `npm run lint` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run build` — Build the production frontend bundle into `dist/`
- `npm start` — Start the production server

### Environment Variables
See `.env.example` for supported variables:

```bash
PORT=3000
NODE_ENV=production
APP_URL=https://your-flowdesk-domain.com
R2_PRESIGN_SECRET=replace-with-strong-random-secret
```

### API Endpoints
- `GET /api/health` — Service health and runtime metrics
- `GET /api/tickets` — Filtered, paginated ticket list
- `POST /api/tickets` — Create a new support ticket
- `GET /api/tickets/:id` — Ticket details, messages, and staff audit history
- `PATCH /api/tickets/:id` — Update status, priority, category, or assignment
- `DELETE /api/tickets/:id` — Permanently delete a ticket (Admin only)
- `POST /api/tickets/:id/messages` — Post a customer reply or staff internal note
- `POST /api/upload` — Upload a validated file attachment
- `GET /api/analytics` — Real-time ticket and workload analytics (Staff only)
