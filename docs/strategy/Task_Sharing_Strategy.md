📌 Task Sharing Roadmap for Lucce

🚀 Pre-MVP (Phase 1) — Email-Only Sharing

Goal: Ship quickly with universal compatibility.

Tasks:
	•	Infrastructure
	•	Add “Send Task via Email” option in UI (capture screen + inbox).
	•	Implement simple email template for outbound tasks (plain text + metadata in subject line).
	•	Support sending to any email address from Lucce.
	•	Add minimal settings panel for SMTP/email configuration.
	•	Inbox Integration
	•	Build email parser to detect “Lucce tasks” (look for #LucceTask subject tag or JSON blob in body).
	•	Auto-insert parsed task into recipient’s inbox with From: [sender email] tag.
	•	Handle non-Lucce emails (task comes in as unstructured note, tagged External).
	•	UX
	•	Show “Sent” confirmation.
	•	Tag received tasks automatically (@From: Alice).
	•	Add error handling for failed email sends (queue + retry).
	•	Testing
	•	Validate cross-provider (Gmail, Outlook, custom domains).
	•	Confirm fallback experience for non-Lucce users.

✅ Outcome: Tasks can be shared with anyone via email. Lucce users get structured import; others just see plain text.

⸻

🛠️ Post-MVP (Phase 2) — Lucce Relay API (Clean Experience)

Goal: Provide direct, structured Lucce-to-Lucce sharing.

Tasks:
	•	Infrastructure
	•	Spin up minimal Lucce Relay server (task exchange API).
	•	Create lightweight user identity system (Lucce handle + public key).
	•	Encrypt tasks in transit (e.g., libsodium, asymmetric keys).
	•	Add delivery receipts (task successfully received).
	•	App Changes
	•	Enable “Send to Lucce handle” (e.g., @bob.lucce) in addition to email.
	•	Store known contacts locally for quick re-share.
	•	Show delivery status (Delivered, Pending, Failed).
	•	Inbox Integration
	•	Direct delivery into Lucce inbox (bypass email).
	•	Auto-tag shared tasks with sender handle (@From: Bob).
	•	Support “accept / ignore” for incoming tasks.
	•	Fallbacks
	•	If relay unavailable, queue and retry.
	•	Testing
	•	Validate end-to-end encryption.
	•	Stress test relay under load.

✅ Outcome: Lucce-to-Lucce users enjoy seamless task sharing. Email still works but feels secondary.

⸻

🌍 Post-MVP (Phase 3) — Hybrid System (Best of Both)

Goal: Combine relay + email fallback for universal reach.

Tasks:
	•	Smart Delivery
	•	Detect if recipient has Lucce handle → use relay.
	•	If no handle → send email automatically.
	•	If email fails → retry via relay invitation (or notify sender).
	•	Cross-System Features
	•	Embed structured JSON payloads inside emails for smoother parsing.
	•	Show “This contact is on Lucce / not on Lucce” in UI.
	•	Provide install link in fallback emails.
	•	UX Enhancements
	•	Allow grouping shared tasks into a “Shared” context.
	•	Add read receipts (optional toggle).
	•	Surface a lightweight “shared history” log for transparency.
	•	Advanced Scenarios
	•	Support recurring shared contexts (e.g., shared shopping list).
	•	Add option to request confirmation (“Alice marked complete”).

✅ Outcome:
	•	Lucce-native → smooth, encrypted relay.
	•	External → email fallback.
	•	Users never have to think about transport method — it “just works.”

⸻

🌟 Vision Recap
	•	Phase 1: Email hack → ship fast, universal.
	•	Phase 2: Clean Lucce-native relay → best UX for adopters.
	•	Phase 3: Hybrid → universal + seamless → viral adoption path.

⸻

📦 Lucce Task Payload Format (v1)

Aiming to design a task payload format that’s:
	1.	Simple enough for Phase 1 (email).
	2.	Structured enough to grow into Phase 2 (relay API).
	3.	Backward-compatible through Phase 3 (hybrid).

We’ll use JSON as the core payload.

Example JSON Payload

{
  "version": "1.0",
  "task_id": "lucce-2025-09-28-abc123",
  "title": "Pick up oat milk",
  "notes": "Whole Foods run this afternoon.",
  "from": {
    "name": "Alice",
    "handle": "@alice.lucce",
    "email": "alice@example.com"
  },
  "to": {
    "name": "Bob",
    "handle": "@bob.lucce",
    "email": "bob@example.com"
  },
  "metadata": {
    "created_at": "2025-09-28T18:30:00Z",
    "due": "2025-09-29T00:00:00Z",
    "tags": ["errand", "family"],
    "priority": "normal"
  }
}


⸻

📧 Phase 1 (Email Transport)
	•	Subject line format:

[LucceTask] Pick up oat milk


	•	Body:

Here's a task from Alice to Bob:

Pick up oat milk
Whole Foods run this afternoon.

-- Lucce Metadata (JSON below) --
{
  "version": "1.0",
  "task_id": "lucce-2025-09-28-abc123",
  "from": { "email": "alice@example.com" },
  "to": { "email": "bob@example.com" }
}


	•	✅ If recipient is Lucce → parse JSON.
	•	✅ If recipient isn’t Lucce → they just read plain text.

⸻

🔐 Phase 2 (Relay Transport)
	•	Send JSON directly via API endpoint:
POST /api/v1/tasks/send
Payload = exact same JSON.
	•	Encryption layer wraps JSON, but schema stays the same.
	•	✅ No breakage: Lucce-native clients already know JSON structure.

⸻

🌍 Phase 3 (Hybrid Transport)
	•	Smart delivery picks relay or email.
	•	If email → include JSON as before (body or attachment).
	•	If relay → just send JSON.
	•	✅ Same format everywhere, no migration needed.

⸻

🔧 Extensions for Later
	•	status field: sent | delivered | read | accepted | completed.
	•	attachments: optional links/files.
	•	context: shared project or list name.
	•	recurrence: e.g., "weekly" or cron-like expression.

⸻

Goal: lock in a stable schema now so we can scale up features later without breaking early adopters
