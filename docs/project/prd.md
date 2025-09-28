Lucce – AI-Guided GTD Assistant

Project Name: Lucce
Author: P R
Date: 2025-09-27
Status: Draft
Version: 0.2

⸻

Overview

Lucce is an AI-powered productivity assistant built to help users implement the GTD (Getting Things Done) methodology. It enables rapid capture of ideas via text or voice and provides AI-assisted daily processing of inbox items, offering suggestions for categorization, prioritization, and next actions.

⸻

Goals
	•	Fast Capture: Allow quick entry of ideas, tasks, and notes via text or voice with zero friction.
	•	Offline-first: Ensure full functionality without internet access.
	•	AI Guidance: Use local AI to assist with GTD processing steps.
	•	Expandability: Provide optional sync with Notion or other services, but keep local storage primary.

⸻

Core Features (Implemented)
	•	Capture: Empty note interface, voice-to-text support, auto-save to inbox.
	•	Inbox Management: Group by date, advanced search, and filter capabilities.
	•	AI Processing: Daily inbox review; classification of actionable vs non-actionable items; suggested project/category; suggested next actions; user confirmation.
	•	Project Management: Complete project lifecycle management with action tracking.
	•	Local Database: SQLite as the primary offline-first data store with performance optimization.
	•	Local AI: Integration with LLaMA models via llama.cpp; offline processing capability.
	•	GTD Structure: Inbox → Next Actions, Waiting For, Someday/Maybe, Reference.

Advanced Features (Implemented)
	•	Design System: Complete component library with themes, accessibility, and responsive design.
	•	Performance Monitoring: Real-time performance tracking and optimization tools.
	•	Data Management: Export/import, migration, and database optimization capabilities.
	•	Analytics Dashboard: Productivity metrics, processing statistics, and user insights.
	•	User Settings: Comprehensive configuration and preference management system.
	•	Cloud Sync: Notion API integration with conflict resolution and selective sync.
	•	Search & Filter: Advanced search across all data with multiple filter criteria.
	•	Weekly Review: Comprehensive weekly review dashboard with project status tracking.

⸻

Future Features (Planned)
	•	Advanced prioritization using passion, realism, and streak metrics.
	•	Integrations with Todoist and Google Calendar.
	•	Mobile app development.
	•	Task summarization, duplicate detection, and scheduling recommendations.
	•	Customizable AI behavior and models.
	•	Advanced analytics and reporting.
	•	Team collaboration features.

⸻

Technical Architecture

Core Principles
	•	Offline-first: The app must be fully usable without internet access.
	•	Lightweight & local: Store all data on-device with minimal dependencies.
	•	Optional sync: Cloud integrations (e.g., Notion) are secondary, not required.

Components

1. Local Database (Primary Store)
	•	SQLite (via better-sqlite3 in Node/Electron or native bindings on mobile).
	•	Stores:
	•	Inbox items (raw text + optional voice transcription).
	•	Metadata: created date, modified date, category, status, AI-suggested next actions.
	•	GTD lists: Next Actions, Waiting For, Someday/Maybe, Reference.
	•	AI session history (audit trail of suggestions/edits).

2. AI Layer
	•	Local LLaMA model via llama.cpp (embedded or through llama-hub service).
	•	Runs classification and suggestion tasks offline:
	•	Actionable vs non-actionable.
	•	Suggested project/category.
	•	Suggested next action phrasing.

3. Capture Interface
	•	Empty note view (zero distractions) for text capture.
	•	Voice-to-text option:
	•	Browser/Web: Web Speech API.
	•	Desktop/Mobile: Native APIs (macOS, iOS, Android speech recognition).
	•	Notes instantly saved to local SQLite inbox.

4. Processing Interface
	•	Daily AI-guided inbox review.
	•	User confirms/edits AI suggestions.
	•	Items get moved from Inbox → GTD buckets in SQLite.

5. Optional Cloud Sync (Secondary Store)
	•	Notion API (or others like Todoist/Calendar) for backup and cross-device visibility.
	•	Sync strategy:
	•	Push/pull when online.
	•	Use last_updated timestamps to resolve conflicts.
	•	Not required for daily use.

⸻

MVP Stack
	•	Frontend: React (web + Electron wrapper for desktop).
	•	Database: SQLite (local, file-based).
	•	Backend (optional): Node.js/Express if integrations require server mediation.
	•	AI: LLaMA via llama.cpp (embedded or llama-hub).
	•	Sync: Notion API (optional).

⸻

Success Metrics
	•	Capture Speed: Average time from opening the app to saving a note.
	•	Daily Review Completion: % of users completing AI-guided daily review.
	•	AI Accuracy: % of AI suggestions accepted without modification.
	•	Offline Reliability: % of app functions usable without internet.

⸻

Risks & Mitigations
	•	AI Overreach: Users may feel overwhelmed by AI suggestions → Mitigation: keep user in control with confirmation/editing flow.
	•	Data Loss Risk: If using local storage only → Mitigation: encourage optional cloud sync (Notion/backup).
	•	Performance Issues: Running LLaMA locally may be slow on low-end devices → Mitigation: allow model size/config to be adjusted.

⸻

Roadmap

MVP (0.1):
	•	Capture (text + voice)
	•	Local SQLite inbox
	•	Daily AI-guided processing
	•	GTD list management

Post-MVP (0.2 – 0.5):
	•	Notion sync
	•	Advanced prioritization metrics
	•	Weekly review dashboard
	•	Calendar/Todoist integration
	•	Mobile support
	•	Customizable AI models