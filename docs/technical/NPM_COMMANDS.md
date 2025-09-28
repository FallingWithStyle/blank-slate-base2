# Lucce NPM Commands Reference

This document provides a comprehensive guide to all available NPM commands for running the Lucce AI-Guided GTD Assistant core systems.

## 🚀 Quick Start Commands

### Basic Development
```bash
# Start full development environment (AI server + frontend)
npm start

# Start mobile-optimized development environment
npm start:mobile

# Start only the AI server
npm start:ai

# Start mobile-optimized AI server
npm start:ai:mobile
```

### Complete Development Environment
```bash
# Start all services with database watching
npm run dev:all

# Start mobile-optimized with all services
npm run dev:mobile:all
```

## 🗄️ Database Commands

### Database Management
```bash
# Initialize database schema
npm run db:init

# Run database migrations
npm run db:migrate

# Optimize database performance
npm run db:optimize

# Watch database for changes and auto-optimize
npm run db:watch
```

### Database Backup & Restore
```bash
# Create database backup
npm run db:backup

# Restore from backup
npm run db:restore

# Export data to various formats
npm run export:data

# Import data from backup
npm run import:data
```

## 🤖 AI Service Commands

### AI Server Management
```bash
# Start LLaMA 7B server (port 3001)
npm run llama-server

# Start mobile-optimized LLaMA 3.2 3B server (port 3001)
npm run mobile-server

# Test AI service connection
npm run ai:test

# Classify content using AI
npm run ai:classify "Your content here"
```

## 🔄 Cloud Sync Commands

### Notion Integration
```bash
# Sync local data to Notion
npm run sync:notion

# Pull data from Notion
npm run sync:pull

# Check sync status
npm run sync:status

# Export to Notion
npm run export:notion
```

## 📊 Review System Commands

### GTD Review Workflows
```bash
# Start daily GTD review
npm run review:daily

# Start weekly GTD review
npm run review:weekly

# Get review metrics and analytics
npm run review:metrics
```

## 🏥 Health & Monitoring Commands

### Service Health Checks
```bash
# Check AI server health
npm run health

# Check mobile AI server health
npm run health:mobile

# Check frontend health
npm run health:frontend

# Monitor all services
npm run monitor

# Check overall system status
npm run status
```

### Log Management
```bash
# View AI server logs
npm run logs:ai

# View database logs
npm run logs:db

# View all logs
npm run logs:all
```

## 🧹 Maintenance Commands

### Cleanup Operations
```bash
# Clean build artifacts and cache
npm run clean

# Clean database files
npm run clean:db

# Clean everything
npm run clean:all
```

### Setup Commands
```bash
# Complete project setup
npm run setup

# Mobile-optimized setup
npm run setup:mobile
```

## 🚀 Production Commands

### Production Build & Deploy
```bash
# Build for production with optimizations
npm run prod:build

# Start production environment
npm run prod:start

# Prepare for deployment
npm run prod:deploy
```

## 📋 Port Allocation

Following the Switchboard localhosts allocation strategy, services run on:

- **Frontend (Vite)**: Port 5173
- **AI Server (LLaMA 7B)**: Port 3001
- **Mobile AI Server (LLaMA 3.2 3B)**: Port 3002
- **Database**: Local SQLite file
- **Cloud Sync**: External APIs (Notion, etc.)

**Port Range**: 3000-3029 (Development & AI Tools category)
- Port 3001: Main AI server (LLaMA 7B)
- Port 3002: Mobile AI server (LLaMA 3.2 3B)
- Ports 3003-3009: Reserved for future Lucce services

## 🔧 Development Workflow Examples

### Daily Development
```bash
# Start everything for development
npm run dev:all

# In another terminal, monitor health
npm run monitor
```

### Mobile Development
```bash
# Start mobile-optimized environment
npm run dev:mobile:all

# Test mobile AI performance
npm run ai:classify "Test mobile classification"
```

### Database Maintenance
```bash
# Optimize database
npm run db:optimize

# Create backup before major changes
npm run db:backup

# Check sync status
npm run sync:status
```

### AI Testing
```bash
# Test AI connection
npm run ai:test

# Classify sample content
npm run ai:classify "Call dentist to schedule cleaning"

# Check AI server health
npm run health
```

## 🚨 Troubleshooting

### Common Issues
1. **AI Server not responding**: Run `npm run health` to check status
2. **Database errors**: Run `npm run db:optimize` to fix issues
3. **Sync problems**: Run `npm run sync:status` to check connectivity
4. **Port conflicts**: Check if ports 3001 or 5173 are in use

### Reset Everything
```bash
# Nuclear option - clean and reinstall
npm run clean:all
npm run setup
```

## 📝 Notes

- All commands are designed to work offline-first
- AI commands require LLaMA models in the `models/` directory
- Database commands work with local SQLite files
- Cloud sync commands require proper API configuration
- Health checks provide quick status overview
- Logs are stored in the `logs/` directory (created automatically)

For more detailed information about specific services, refer to the individual service documentation in `src/services/`.
