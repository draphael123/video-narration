import * as fs from 'fs';
import * as path from 'path';

interface CleanupOptions {
  maxAgeMs?: number; // Maximum age of files in milliseconds
  dryRun?: boolean; // If true, only log what would be deleted
}

interface CleanupResult {
  deleted: string[];
  failed: string[];
  totalSize: number;
}

const DEFAULT_MAX_AGE_MS = 60 * 60 * 1000; // 1 hour

/**
 * Cleanup temporary files older than maxAge
 */
export async function cleanupTempFiles(
  options: CleanupOptions = {}
): Promise<CleanupResult> {
  const { maxAgeMs = DEFAULT_MAX_AGE_MS, dryRun = false } = options;
  const baseDir = process.env.TEMP_STORAGE_PATH || './tmp';
  const dirs = ['videos', 'audio', 'output'];
  
  const result: CleanupResult = {
    deleted: [],
    failed: [],
    totalSize: 0,
  };
  
  const now = Date.now();
  
  for (const dir of dirs) {
    const dirPath = path.join(baseDir, dir);
    
    if (!fs.existsSync(dirPath)) {
      continue;
    }
    
    const files = fs.readdirSync(dirPath);
    
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      
      try {
        const stats = fs.statSync(filePath);
        const age = now - stats.mtimeMs;
        
        if (age > maxAgeMs) {
          result.totalSize += stats.size;
          
          if (dryRun) {
            console.log(`[DRY RUN] Would delete: ${filePath} (age: ${Math.round(age / 1000 / 60)}min)`);
            result.deleted.push(filePath);
          } else {
            fs.unlinkSync(filePath);
            console.log(`Deleted: ${filePath}`);
            result.deleted.push(filePath);
          }
        }
      } catch (error) {
        console.error(`Failed to process ${filePath}:`, error);
        result.failed.push(filePath);
      }
    }
  }
  
  return result;
}

/**
 * Get storage statistics
 */
export function getStorageStats(): {
  videos: { count: number; size: number };
  audio: { count: number; size: number };
  output: { count: number; size: number };
  total: { count: number; size: number };
} {
  const baseDir = process.env.TEMP_STORAGE_PATH || './tmp';
  const dirs = ['videos', 'audio', 'output'] as const;
  
  const stats = {
    videos: { count: 0, size: 0 },
    audio: { count: 0, size: 0 },
    output: { count: 0, size: 0 },
    total: { count: 0, size: 0 },
  };
  
  for (const dir of dirs) {
    const dirPath = path.join(baseDir, dir);
    
    if (!fs.existsSync(dirPath)) {
      continue;
    }
    
    const files = fs.readdirSync(dirPath);
    
    for (const file of files) {
      const filePath = path.join(dirPath, file);
      try {
        const fileStats = fs.statSync(filePath);
        stats[dir].count++;
        stats[dir].size += fileStats.size;
        stats.total.count++;
        stats.total.size += fileStats.size;
      } catch {
        // Ignore errors
      }
    }
  }
  
  return stats;
}

/**
 * Schedule periodic cleanup
 */
let cleanupInterval: NodeJS.Timeout | null = null;

export function startCleanupScheduler(intervalMs: number = 15 * 60 * 1000): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
  }
  
  console.log(`Starting cleanup scheduler (interval: ${intervalMs / 1000 / 60}min)`);
  
  // Run immediately
  cleanupTempFiles().then((result) => {
    if (result.deleted.length > 0) {
      console.log(`Initial cleanup: deleted ${result.deleted.length} files, freed ${formatBytes(result.totalSize)}`);
    }
  });
  
  // Schedule periodic runs
  cleanupInterval = setInterval(async () => {
    const result = await cleanupTempFiles();
    if (result.deleted.length > 0) {
      console.log(`Scheduled cleanup: deleted ${result.deleted.length} files, freed ${formatBytes(result.totalSize)}`);
    }
  }, intervalMs);
}

export function stopCleanupScheduler(): void {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
    console.log('Cleanup scheduler stopped');
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * CLI runner for manual cleanup
 */
export async function runCleanup(): Promise<void> {
  console.log('Running manual cleanup...');
  console.log('');
  
  // Show current stats
  const statsBefore = getStorageStats();
  console.log('Storage before cleanup:');
  console.log(`  Videos: ${statsBefore.videos.count} files, ${formatBytes(statsBefore.videos.size)}`);
  console.log(`  Audio:  ${statsBefore.audio.count} files, ${formatBytes(statsBefore.audio.size)}`);
  console.log(`  Output: ${statsBefore.output.count} files, ${formatBytes(statsBefore.output.size)}`);
  console.log(`  Total:  ${statsBefore.total.count} files, ${formatBytes(statsBefore.total.size)}`);
  console.log('');
  
  // Run cleanup
  const result = await cleanupTempFiles();
  
  console.log(`Deleted: ${result.deleted.length} files`);
  console.log(`Failed:  ${result.failed.length} files`);
  console.log(`Freed:   ${formatBytes(result.totalSize)}`);
}

// If run directly
if (require.main === module) {
  runCleanup();
}

