import { NextResponse } from 'next/server';
import { readCache, writeCache } from '@/lib/cache/fileCache';
import { fetchProgram } from '@/lib/scraper';
import { Program } from '@/lib/types';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ programId: string }> }
) {
  const { programId } = await params;
  
  try {
    // Check cache first
    const cacheKey = `programs/${programId}`;
    const cached = await readCache<Program>(cacheKey);
    
    if (cached) {
      return NextResponse.json({
        success: true,
        data: cached,
        cached: true
      });
    }
    
    // Fetch from UofA calendar
    const program = await fetchProgram(programId);
    
    // Store permanently in cache
    await writeCache(cacheKey, program);
    
    return NextResponse.json({
      success: true,
      data: program,
      cached: false
    });
  } catch (error) {
    console.error(`Error fetching program ${programId}:`, error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to fetch program'
      },
      { status: 500 }
    );
  }
}
