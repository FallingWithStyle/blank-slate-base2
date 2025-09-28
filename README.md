# Lucce - AI-Guided GTD Assistant

## Overview

Lucce is an AI-powered productivity assistant built to help users implement the GTD (Getting Things Done) methodology. It enables rapid capture of ideas via text or voice and provides AI-assisted daily processing of inbox items, offering suggestions for categorization, prioritization, and next actions.

The app follows core GTD principles: Capture Everything, Clarify, Organize, Reflect, and Engage, with AI assistance that enhances rather than replaces user decision-making.

## 📚 Documentation

This project's documentation is organized in the `docs/` folder:

- **[Project Documentation](docs/project/)** - Core project files
  - [PRD](docs/project/prd.md) - Product Requirements Document
  - [Task List](docs/project/task-list.md) - Development tasks and progress

- **[Strategy & Planning](docs/strategy/)** - Strategic documents
  - [GTD Strategy](docs/strategy/GTD%20Strategy.md) - Getting Things Done methodology
  - [Pronunciation & Voice Identity](docs/strategy/Pronunciation%20%26%20Voice%20Identity.md) - Voice strategy

- **[Reports](docs/reports/)** - EPIC reports and validation documents
  - Various EPIC completion and QA reports

- **[Technical Documentation](docs/technical/)** - Technical guides
  - [NPM Commands](docs/technical/NPM_COMMANDS.md) - Development commands

## Features

### MVP Features
- **Fast Capture**: Empty note interface with voice-to-text support for zero-friction idea capture
- **Inbox Management**: Group notes by date with search and filter capabilities
- **AI Processing**: Daily inbox review with AI-assisted classification of actionable vs non-actionable items
- **GTD Structure**: Complete GTD workflow with Next Actions, Waiting For, Someday/Maybe, and Reference buckets
- **Local Database**: SQLite-based offline-first data storage
- **Local AI**: Integration with LLaMA models via llama.cpp for offline processing

### Post-MVP Features
- Advanced prioritization using passion, realism, and streak metrics
- Integrations with Notion, Todoist, and Google Calendar
- Mobile-friendly dashboard and weekly review
- Task summarization, duplicate detection, and scheduling recommendations
- Offline-first multi-device sync
- Customizable AI behavior and models

## Getting Started

### Prerequisites
- Node.js 18+ 
- SQLite3
- LLaMA model files (for local AI processing)
- Modern web browser with Web Speech API support

### Installation
```bash
git clone https://github.com/your-org/lucce.git
cd lucce
npm install
npm run dev
```

### AI Model Setup
1. Download LLaMA model files to the `models/` directory
2. Configure model path in the application settings
3. Ensure sufficient disk space for model storage

## Usage

### Daily Workflow
1. **Capture**: Open the app and quickly capture thoughts via text or voice
2. **Process**: Use the AI-guided daily review to categorize inbox items
3. **Organize**: Move items to appropriate GTD buckets (Next Actions, Waiting For, etc.)
4. **Review**: Conduct weekly reviews to maintain system trust

### AI Assistance
The AI provides suggestions for:
- Actionable vs non-actionable classification
- Project/category assignment
- Next action phrasing
- Priority recommendations

All AI suggestions require user confirmation before implementation.

## Project Structure

```
/lucce
  ├── src/                    # Source code
  │   ├── components/         # React components
  │   ├── services/          # AI and database services
  │   ├── utils/             # Utility functions
  │   └── hooks/             # Custom React hooks
  ├── models/                # LLaMA model files
  ├── database/              # SQLite database files
  ├── docs/                  # Documentation
  │   ├── project/           # Project documentation
  │   │   ├── prd.md         # Product Requirements Document
  │   │   └── task-list.md   # Task list and progress tracking
  │   ├── strategy/          # Strategy and planning documents
  │   ├── reports/           # EPIC reports and validation docs
  │   └── technical/         # Technical documentation
  ├── tests/                 # Unit and integration tests
  └── README.md              # Project overview (this file)
```

## Technical Architecture

### Core Principles
- **Offline-first**: Full functionality without internet access
- **Lightweight & local**: Minimal dependencies with on-device storage
- **Optional sync**: Cloud integrations are secondary, not required

### Tech Stack
- **Frontend**: React with Electron wrapper for desktop
- **Database**: SQLite (better-sqlite3)
- **AI**: LLaMA via llama.cpp
- **Backend**: Node.js/Express (optional for integrations)
- **Sync**: Notion API (optional)

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/new-feature`)
3. Follow the GTD principles in your development workflow
4. Write tests for new features
5. Commit changes using conventional commit format
6. Push to the branch (`git push origin feature/new-feature`)
7. Open a Pull Request

## License

MIT License - see LICENSE file for details

## Acknowledgements

- David Allen for the Getting Things Done methodology
- LLaMA team for the open-source language model
- React and Electron communities for the development framework
- SQLite team for the reliable local database solution