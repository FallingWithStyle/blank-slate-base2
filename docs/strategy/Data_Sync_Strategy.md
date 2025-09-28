# Data Sync Strategy

**Version**: 1.0  
**Date**: 2025-01-27  
**Status**: Draft  
**Author**: AI Assistant  

---

## Executive Summary

This document outlines Lucce's comprehensive data synchronization strategy, designed to provide users with flexible, user-friendly options for syncing their GTD data across devices. The strategy moves away from the current Notion-only dependency toward a multi-tier approach that accommodates users of all technical levels.

## Current State Analysis

### Existing Implementation
- **Primary Sync**: Notion API integration only
- **Storage**: SQLite database (partially implemented)
- **User Experience**: Complex setup requiring API keys and database IDs
- **Barriers**: High technical barrier for non-Notion users

### Identified Pain Points
1. **Notion Dependency**: Single point of failure, high setup complexity
2. **Technical Barriers**: API key management, database configuration
3. **Limited Options**: No alternatives for users who don't use Notion
4. **Poor UX**: Complex setup process, unclear error messages
5. **Sync Reliability**: Basic conflict resolution, limited error handling

---

## Strategic Vision

### Core Principles
- **User-Centric**: Sync options that match user technical comfort levels
- **Progressive Complexity**: Simple options for beginners, advanced features for power users
- **Offline-First**: Full functionality without internet, sync when available
- **Reliability**: Multiple sync options to prevent single points of failure
- **Privacy**: User data remains under user control

### Success Metrics
- **Adoption Rate**: 80% of users actively using sync within 30 days
- **Setup Success**: 95% of users complete sync setup without support
- **Sync Reliability**: 99% successful sync operations
- **User Satisfaction**: 4.5+ star rating for sync functionality

---

## Multi-Tier Sync Architecture

### Tier 1: Simple File-Based Sync (Primary)
**Target Users**: All users, especially non-technical users  
**Complexity**: Low  
**Setup Time**: < 2 minutes  

#### Features
- **One-Click Export**: Export data to JSON/CSV files
- **Cloud Storage Integration**: Direct save to Google Drive, Dropbox, iCloud
- **Automatic Backup**: Scheduled exports every 6 hours
- **Manual Import**: Simple file picker for importing data
- **Conflict Resolution**: "Keep newer" or "Manual choose" options

#### Implementation
```typescript
interface FileSyncProvider {
  exportToCloud(): Promise<SyncResult>;
  importFromCloud(): Promise<SyncResult>;
  scheduleBackup(interval: number): void;
  getBackupHistory(): BackupHistory[];
}
```

### Tier 2: Direct Cloud Storage Sync
**Target Users**: Users comfortable with cloud services  
**Complexity**: Medium  
**Setup Time**: < 5 minutes  

#### Supported Services
- **Google Drive**: Direct API integration
- **Dropbox**: Direct API integration
- **OneDrive**: Microsoft ecosystem integration
- **iCloud**: Apple ecosystem integration (stretch goal - complex implementation)

#### Features
- **Automatic Sync**: Real-time or scheduled sync
- **Bidirectional Sync**: Changes sync both ways
- **Selective Sync**: Choose which data to sync
- **Sync Status**: Clear indicators of sync state
- **Error Recovery**: Automatic retry with user notification

### Tier 3: Advanced Integrations (Power Users)
**Target Users**: Technical users, existing Notion users  
**Complexity**: High  
**Setup Time**: 10-15 minutes  

#### Supported Services
- **Notion**: Simplified setup process
- **Todoist**: Task management integration
- **Google Calendar**: Calendar synchronization
- **Custom Webhooks**: User-defined endpoints

#### Features
- **Real-Time Sync**: Instant synchronization
- **Advanced Conflict Resolution**: AI-powered conflict resolution
- **Multi-Source Sync**: Sync from multiple services simultaneously
- **Custom Mappings**: User-defined data field mappings

### Tier 4: Fly.io-Backed Sync (Recommended)
**Target Users**: All users wanting seamless multi-device sync  
**Complexity**: Low  
**Setup Time**: < 2 minutes  

#### Features
- **Real-Time Coordination**: Central server manages sync between devices
- **Automatic Device Discovery**: See all your devices in one place
- **Smart Conflict Resolution**: Server-side conflict detection and resolution
- **Offline Queue**: Changes sync when you come back online
- **Global Performance**: Edge deployment for fast sync worldwide

#### Architecture
```typescript
interface FlyioSyncProvider {
  // User Management
  createAccount(userData: CreateAccountData): Promise<UserAccount>;
  registerDevice(deviceInfo: DeviceInfo): Promise<void>;
  getDevices(userId: string): Promise<DeviceInfo[]>;
  
  // Sync Operations
  pushChanges(userId: string, deviceId: string, changes: SyncData): Promise<SyncResult>;
  pullChanges(userId: string, deviceId: string): Promise<SyncData>;
  getSyncStatus(userId: string): Promise<SyncStatus>;
  
  // Conflict Resolution
  detectConflicts(userId: string): Promise<Conflict[]>;
  resolveConflict(conflictId: string, resolution: ConflictResolution): Promise<void>;
}
```

#### Benefits
- **Zero External Dependencies**: Uses your existing fly.io setup
- **Persistent Storage**: SQLite database survives deployments
- **Global Edge Deployment**: Low latency worldwide
- **Secure Environment**: Encrypted secrets and credentials
- **Real-Time Coordination**: Instant device discovery and sync status
- **Automatic Fallback**: Switches to file-based sync if Fly.io unavailable

#### Risk Mitigation
- **Fallback Strategy**: Automatic fallback to Tier 1 (file-based sync) if Fly.io is down
- **Daily Backups**: Automated SQLite snapshots to prevent data loss
- **Health Monitoring**: Real-time sync status indicators in app dashboard
- **Graceful Degradation**: App remains fully functional during sync outages

### Tier 5: Peer-to-Peer Sync (Research/Experimental)
**Target Users**: Privacy-conscious users, offline scenarios  
**Complexity**: High  
**Setup Time**: < 3 minutes  
**Status**: Research phase - not committed to implementation

#### Features
- **WebRTC Sync**: Direct device-to-device communication
- **QR Code Setup**: Quick device pairing
- **Local Network Sync**: WiFi-based sync without internet
- **Encrypted Transport**: End-to-end encryption

#### Challenges
- **Firewall/NAT Issues**: Complex network traversal requirements
- **Support Overhead**: High complexity for small user base
- **Platform Dependencies**: Requires native implementations per platform

---

## User Experience Design

### Onboarding Flow
1. **Welcome Screen**: "Sync your data across devices"
2. **Primary Option**: 
   - **"Start Syncing"** (Fly.io-backed, one-click setup)
3. **Advanced Options** (collapsed by default):
   - "Save to Google Drive" (one-click OAuth)
   - "Save to Dropbox" (one-click OAuth)
   - "Export files manually" (traditional file export)
   - "Advanced setup" (Notion, custom integrations)
4. **Guided Configuration**: Step-by-step setup wizards
5. **Test Connection**: Verify sync works before saving
6. **Success Confirmation**: Clear indication that setup is complete

### Sync Management Interface
1. **Sync Dashboard**: Overview of all active sync sources
2. **Per-Device Status**: 
   - Device name and last synced timestamp
   - 🟢 Synced (last sync < 1 hour)
   - 🟡 Pending (sync in progress or delayed)
   - 🔴 Error (sync failed, needs attention)
3. **Quick Actions**:
   - "Sync Now" button
   - "Export Backup" button
   - "Import Data" button
   - "View Sync History" link
4. **Conflict Resolution**: 
   - Field-level conflict detection (title, notes, tags separately)
   - Visual diff interface for manual resolution
   - Auto-merge for non-conflicting changes

### Error Handling
1. **Clear Error Messages**: User-friendly descriptions of what went wrong
2. **Recovery Suggestions**: Specific steps to resolve issues
3. **Retry Mechanisms**: Automatic retry with exponential backoff
4. **Fallback Options**: Alternative sync methods when primary fails

---

## Technical Implementation

### Sync Service Architecture
```typescript
interface SyncProvider {
  name: string;
  type: 'file' | 'cloud' | 'api' | 'p2p';
  priority: number;
  isAvailable(): Promise<boolean>;
  setup(): Promise<SetupResult>;
  syncTo(): Promise<SyncResult>;
  syncFrom(): Promise<SyncResult>;
  getStatus(): Promise<SyncStatus>;
  cleanup(): Promise<void>;
}
```

### Provider Registry
```typescript
class SyncProviderRegistry {
  private providers: Map<string, SyncProvider> = new Map();
  
  register(provider: SyncProvider): void;
  getAvailableProviders(): SyncProvider[];
  getProvider(name: string): SyncProvider | null;
  getRecommendedProvider(): SyncProvider;
}
```

### Sync Manager
```typescript
class SyncManager {
  private registry: SyncProviderRegistry;
  private conflictResolver: ConflictResolver;
  private scheduler: SyncScheduler;
  
  async initialize(): Promise<void>;
  async syncAll(): Promise<SyncResult[]>;
  async syncProvider(name: string): Promise<SyncResult>;
  async resolveConflicts(conflicts: Conflict[]): Promise<void>;
  getSyncStatus(): Promise<SyncStatus[]>;
}
```

### Conflict Resolution
```typescript
interface ConflictResolver {
  detectConflicts(local: any, remote: any): Conflict[];
  resolveConflict(conflict: Conflict, strategy: ResolutionStrategy): any;
  getResolutionStrategies(): ResolutionStrategy[];
}

enum ResolutionStrategy {
  KEEP_LOCAL = 'keep_local',
  KEEP_REMOTE = 'keep_remote',
  KEEP_NEWER = 'keep_newer',
  MERGE = 'merge',
  MANUAL = 'manual'
}
```

---

## Implementation Roadmap

### Phase 1: Fly.io-Backed Sync (Weeks 1-2)
**Priority**: High  
**Effort**: 2 weeks  

#### Deliverables
- Fly.io backend API for user management
- Device registration and discovery
- Basic sync coordination
- Conflict detection and resolution
- Frontend integration

#### Success Criteria
- Users can create accounts and register devices in < 2 minutes
- 95% of users successfully complete sync setup
- Multi-device sync works seamlessly

### Phase 2: File-Based Sync + Field-Level Conflicts (Weeks 3-4)
**Priority**: High  
**Effort**: 2 weeks  

#### Deliverables
- Enhanced export/import service
- Cloud storage picker UI
- Automatic backup scheduling
- **Field-level conflict resolution** (title, notes, tags separately)
- Sync status indicators with per-device timestamps

#### Success Criteria
- Users can export data to cloud storage in < 2 minutes
- 95% of users successfully complete file-based sync setup
- Backup system runs automatically without user intervention
- Field-level conflicts resolved automatically when possible

### Phase 3: Direct Cloud Integration (Weeks 5-6)
**Priority**: Medium  
**Effort**: 2 weeks  

#### Deliverables
- Google Drive integration
- Dropbox integration
- Unified sync interface
- Sync status dashboard
- Error handling and recovery

#### Success Criteria
- OAuth flow completes in < 30 seconds
- 90% of users prefer cloud integration over file export
- Sync operations complete in < 30 seconds

### Phase 4: Advanced Features (Weeks 7-8)
**Priority**: Medium  
**Effort**: 2 weeks  

#### Deliverables
- Notion integration simplification
- Multiple sync source support
- Advanced conflict resolution
- Sync analytics and monitoring

#### Success Criteria
- Notion setup time reduced by 50%
- Users can sync from multiple sources simultaneously
- Conflict resolution success rate > 95%

### Phase 5: P2P Research & iCloud Integration (Weeks 9-10)
**Priority**: Low  
**Effort**: 2 weeks  

#### Deliverables
- **P2P Research**: Feasibility study and prototype
- **iCloud Integration**: Native iOS/macOS implementation
- **Advanced Analytics**: Detailed sync performance monitoring

#### Success Criteria
- P2P prototype demonstrates basic functionality
- iCloud integration works on Apple devices
- Sync analytics provide actionable insights
- **Note**: P2P implementation not committed - research phase only

---

## Security and Privacy

### Data Protection
- **Encryption at Rest**: All sync data encrypted before storage
- **Encryption in Transit**: HTTPS/TLS for all API communications
- **User Control**: Users choose what data to sync
- **Local First**: Data always stored locally first
- **Daily Backups**: Automated SQLite snapshots on Fly.io
- **Fallback Strategy**: Graceful degradation to file-based sync

### Authentication
- **OAuth 2.0**: For cloud service integrations
- **API Keys**: Encrypted storage for service credentials
- **Session Management**: Secure token handling and refresh

### Privacy Considerations
- **No Data Mining**: Sync data not used for analytics
- **User Ownership**: Users own their data and sync destinations
- **Transparent Operations**: Clear indication of what data is synced where

---

## Monitoring and Analytics

### Sync Metrics
- **Success Rate**: Percentage of successful sync operations
- **Sync Duration**: Average time for sync operations
- **Error Frequency**: Rate of sync failures by provider
- **User Adoption**: Percentage of users using each sync method
- **Per-Device Status**: Last synced timestamp for each device
- **Conflict Resolution Rate**: Percentage of conflicts resolved automatically

### Performance Monitoring
- **Sync Speed**: Time to complete sync operations
- **Resource Usage**: CPU and memory usage during sync
- **Network Usage**: Data transfer amounts
- **Error Tracking**: Detailed error logging and categorization

### User Experience Metrics
- **Setup Completion Rate**: Percentage of users who complete sync setup
- **Setup Time**: Average time to complete sync setup
- **User Satisfaction**: Ratings and feedback on sync functionality
- **Support Requests**: Volume and types of sync-related support requests

---

## Risk Assessment and Mitigation

### Technical Risks
| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Fly.io Downtime | High | Low | Automatic fallback to file-based sync |
| API Rate Limits | High | Medium | Implement exponential backoff, multiple providers |
| Data Corruption | High | Low | Validation, daily backups, conflict resolution |
| Security Breach | High | Low | Encryption, secure storage, regular audits |
| SQLite Scaling | Medium | Medium | Monitor usage, plan migration to PostgreSQL if needed |

### Business Risks
| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| Low Adoption | Medium | Medium | User research, iterative design, A/B testing |
| Complex Implementation | High | Medium | Phased rollout, MVP approach, user feedback |
| Maintenance Overhead | Medium | High | Modular design, automated testing, monitoring |

---

## Success Criteria

### User Experience
- **Setup Success Rate**: > 95% of users complete sync setup
- **Setup Time**: < 5 minutes for Tier 1, < 10 minutes for Tier 2
- **User Satisfaction**: > 4.5/5 star rating for sync functionality
- **Support Volume**: < 5% of users require sync-related support

### Technical Performance
- **Sync Success Rate**: > 99% of sync operations succeed
- **Sync Speed**: < 30 seconds for typical data volumes
- **Error Recovery**: > 90% of errors automatically resolved
- **Uptime**: > 99.9% availability for sync services

### Business Impact
- **User Retention**: 20% improvement in user retention
- **Feature Adoption**: 80% of users actively using sync
- **Support Reduction**: 50% reduction in sync-related support requests
- **User Growth**: 15% increase in new user signups

---

## Fly.io Implementation Details

### Backend API Architecture
```typescript
// User Management Endpoints
POST /api/users - Create user account
GET /api/users/:id - Get user account
PUT /api/users/:id - Update user account

// Device Management Endpoints
POST /api/devices - Register device
GET /api/users/:id/devices - Get user's devices
PUT /api/devices/:id - Update device info
DELETE /api/devices/:id - Unregister device

// Sync Coordination Endpoints
POST /api/sync/push - Push changes to server
POST /api/sync/pull - Pull changes from server
GET /api/sync/status/:userId - Get sync status
POST /api/sync/resolve-conflict - Resolve conflicts
```

### Database Schema
```sql
-- User accounts
CREATE TABLE user_accounts (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE,
  display_name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login_at DATETIME
);

-- Device registration
CREATE TABLE user_devices (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  device_name TEXT NOT NULL,
  platform TEXT NOT NULL,
  last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
  sync_status TEXT DEFAULT 'active',
  FOREIGN KEY (user_id) REFERENCES user_accounts (id)
);

-- Sync operations log
CREATE TABLE sync_operations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  operation_type TEXT NOT NULL,
  items_synced INTEGER DEFAULT 0,
  conflicts_count INTEGER DEFAULT 0,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user_accounts (id)
);

-- Conflict tracking
CREATE TABLE sync_conflicts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  conflict_type TEXT NOT NULL,
  local_data TEXT,
  remote_data TEXT,
  resolution TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES user_accounts (id)
);
```

### Frontend Integration
```typescript
class FlyioSyncService {
  private apiBase = 'https://lucce-api.fly.dev';
  
  async createAccount(userData: CreateAccountData): Promise<UserAccount> {
    const response = await fetch(`${this.apiBase}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return response.json();
  }
  
  async registerDevice(deviceInfo: DeviceInfo): Promise<void> {
    await fetch(`${this.apiBase}/api/devices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(deviceInfo)
    });
  }
  
  async syncToServer(changes: SyncData): Promise<SyncResult> {
    const response = await fetch(`${this.apiBase}/api/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes)
    });
    return response.json();
  }
  
  async syncFromServer(): Promise<SyncData> {
    const response = await fetch(`${this.apiBase}/api/sync/pull`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: this.getCurrentUserId() })
    });
    return response.json();
  }
}
```

### Deployment Configuration
```toml
# fly.toml
app = "lucce-api"
primary_region = "ord"

[build]

[env]
  NODE_ENV = "production"
  DATABASE_PATH = "/data/lucce.db"

[[mounts]]
  source = "lucce_data"
  destination = "/data"

[http_service]
  internal_port = 3000
  force_https = true
  auto_stop_machines = true
  auto_start_machines = true
  min_machines_running = 0
  processes = ["app"]

[[vm]]
  cpu_kind = "shared"
  cpus = 1
  memory_mb = 256
```

## Conclusion

This multi-tier sync strategy addresses the current limitations of Notion-only synchronization by providing users with flexible, user-friendly options that match their technical comfort levels. The **Fly.io-backed sync (Tier 4)** is now the recommended primary option, offering seamless multi-device synchronization with minimal setup complexity.

The strategy prioritizes user experience, reliability, and privacy while maintaining the offline-first philosophy that makes Lucce unique. By offering multiple sync options, we reduce single points of failure and ensure that all users can find a sync method that works for their needs.

The implementation roadmap now leads with Fly.io-backed sync, providing immediate value while building toward additional sync options. This approach will significantly improve user satisfaction and adoption while reducing support overhead and technical complexity.
