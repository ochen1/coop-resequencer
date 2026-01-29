import { NextResponse } from 'next/server';
import { clearCache, updateCacheMeta, getCacheStats } from '@/lib/cache/fileCache';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { target } = body; // 'all', 'programs', 'courses', or specific ID
    
    if (target === 'all') {
      await clearCache('programs');
      await clearCache('courses');
    } else if (target === 'programs' || target === 'courses') {
      await clearCache(target);
    }
    
    await updateCacheMeta();
    const stats = await getCacheStats();
    
    return NextResponse.json({
      success: true,
      message: `Cache ${target ? `(${target})` : ''} has been cleared`,
      stats
    });
  } catch (error) {
    console.error('Error refreshing cache:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to refresh cache'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const stats = await getCacheStats();
    
    return NextResponse.json({
      success: true,
      data: stats
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Failed to get cache stats' },
      { status: 500 }
    );
  }
}
