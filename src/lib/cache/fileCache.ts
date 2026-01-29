import fs from 'fs/promises';
import path from 'path';

const CACHE_DIR = path.join(process.cwd(), 'src/data/cache');

/**
 * Read data from the permanent file cache
 * @param key - Cache key (e.g., "courses/ECE-302" or "programs/83925")
 * @returns Cached data or null if not found
 */
export async function readCache<T>(key: string): Promise<T | null> {
  try {
    const filePath = path.join(CACHE_DIR, `${key}.json`);
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data) as T;
  } catch (error) {
    // File doesn't exist or is invalid JSON
    return null;
  }
}

/**
 * Write data to the permanent file cache
 * @param key - Cache key (e.g., "courses/ECE-302")
 * @param data - Data to cache
 */
export async function writeCache<T>(key: string, data: T): Promise<void> {
  const filePath = path.join(CACHE_DIR, `${key}.json`);
  const dir = path.dirname(filePath);
  
  // Ensure directory exists
  await fs.mkdir(dir, { recursive: true });
  
  // Write with pretty formatting for debugging
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * Check if a cache entry exists
 * @param key - Cache key
 * @returns True if cache entry exists
 */
export async function hasCache(key: string): Promise<boolean> {
  try {
    const filePath = path.join(CACHE_DIR, `${key}.json`);
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Delete a cache entry
 * @param key - Cache key
 */
export async function deleteCache(key: string): Promise<void> {
  try {
    const filePath = path.join(CACHE_DIR, `${key}.json`);
    await fs.unlink(filePath);
  } catch {
    // Ignore if file doesn't exist
  }
}

/**
 * List all cached items in a directory
 * @param prefix - Directory prefix (e.g., "courses" or "programs")
 * @returns Array of cache keys
 */
export async function listCache(prefix: string): Promise<string[]> {
  try {
    const dirPath = path.join(CACHE_DIR, prefix);
    const files = await fs.readdir(dirPath);
    return files
      .filter(f => f.endsWith('.json'))
      .map(f => `${prefix}/${f.replace('.json', '')}`);
  } catch {
    return [];
  }
}

/**
 * Clear all cached data in a directory
 * @param prefix - Directory prefix to clear
 */
export async function clearCache(prefix?: string): Promise<void> {
  const targetDir = prefix ? path.join(CACHE_DIR, prefix) : CACHE_DIR;
  
  try {
    const entries = await fs.readdir(targetDir, { withFileTypes: true });
    
    for (const entry of entries) {
      const entryPath = path.join(targetDir, entry.name);
      if (entry.isDirectory()) {
        await fs.rm(entryPath, { recursive: true });
      } else if (entry.name.endsWith('.json')) {
        await fs.unlink(entryPath);
      }
    }
  } catch {
    // Directory doesn't exist, nothing to clear
  }
}

/**
 * Get cache statistics
 */
export async function getCacheStats(): Promise<{
  programs: number;
  courses: number;
  lastUpdated: string | null;
}> {
  const programs = await listCache('programs');
  const courses = await listCache('courses');
  
  // Find most recently modified file
  let lastUpdated: string | null = null;
  
  try {
    const metaPath = path.join(CACHE_DIR, 'meta.json');
    const metaData = await fs.readFile(metaPath, 'utf-8');
    const meta = JSON.parse(metaData);
    lastUpdated = meta.lastUpdated;
  } catch {
    // No meta file yet
  }
  
  return {
    programs: programs.length,
    courses: courses.length,
    lastUpdated
  };
}

/**
 * Update cache metadata
 */
export async function updateCacheMeta(): Promise<void> {
  const stats = await getCacheStats();
  const meta = {
    version: '1.0.0',
    lastUpdated: new Date().toISOString(),
    programCount: stats.programs,
    courseCount: stats.courses
  };
  
  await writeCache('meta', meta);
}
