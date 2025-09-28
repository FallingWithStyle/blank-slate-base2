/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DATABASE_PATH: string
  readonly VITE_AUTO_BACKUP: string
  readonly VITE_BACKUP_INTERVAL: string
  readonly VITE_NOTION_API_KEY: string
  readonly VITE_NOTION_DATABASE_ID: string
  readonly VITE_NOTION_WORKSPACE_ID: string
  readonly VITE_NOTION_GTD_DATABASE_ID: string
  readonly VITE_NOTION_PROJECTS_DATABASE_ID: string
  readonly VITE_AI_MODEL_PATH: string
  readonly VITE_AI_MODEL_TYPE: string
  readonly VITE_AI_MAX_TOKENS: string
  readonly VITE_AI_TEMPERATURE: string
  readonly VITE_AI_ENABLED: string
  readonly VITE_SYNC_ENABLED: string
  readonly VITE_SYNC_INTERVAL: string
  readonly VITE_SYNC_RETRY_ATTEMPTS: string
  readonly VITE_SYNC_RETRY_DELAY: string
  readonly VITE_EXPORT_ENABLED: string
  readonly VITE_EXPORT_MAX_FILE_SIZE: string
  readonly VITE_EXPORT_FORMATS: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
