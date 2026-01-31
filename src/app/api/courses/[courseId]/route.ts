import { NextResponse } from 'next/server';
import { readCache, writeCache } from '@/lib/cache/fileCache';
import { fetchCourse, normalizeCourseId } from '@/lib/scraper';
import { Course } from '@/lib/types';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ courseId: string }> }
) {
  const { courseId } = await params;
  
  // Normalize course ID to canonical format (e.g., "CIV E 330" -> "CIVE-330")
  const normalizedId = normalizeCourseId(courseId);
  
  try {
    // Check cache first
    const cacheKey = `courses/${normalizedId}`;
    const cached = await readCache<Course>(cacheKey);
    
    if (cached) {
      return NextResponse.json({
        success: true,
        data: cached,
        cached: true
      });
    }
    
    // Fetch from UofA catalog
    const course = await fetchCourse(normalizedId);
    
    // Store permanently in cache
    await writeCache(cacheKey, course);
    
    return NextResponse.json({
      success: true,
      data: course,
      cached: false
    });
  } catch (error) {
    console.error(`Error fetching course ${courseId}:`, error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch course'
      },
      { status: 500 }
    );
  }
}
