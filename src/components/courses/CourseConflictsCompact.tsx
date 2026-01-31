'use client';

import { BookOpen, AlertCircle, CheckCircle2, XCircle, RefreshCw, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSequenceStore } from '@/lib/store/sequenceStore';

export function CourseConflictsCompact() {
  const { 
    courseSchedules, 
    courseConflicts, 
    selectedDiscipline,
    isLoadingCourses,
    loadProgramData,
    programId
  } = useSequenceStore();
  
  if (!selectedDiscipline) return null;
  
  if (isLoadingCourses) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading courses...</span>
      </div>
    );
  }
  
  if (courseSchedules.length === 0) {
    return (
      <div className="flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-gray-400" />
        <span className="text-sm text-gray-500">No course data</span>
        {programId && (
          <Button 
            onClick={() => loadProgramData()}
            variant="ghost"
            size="sm"
            className="h-6 px-2.5 text-xs"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Load
          </Button>
        )}
      </div>
    );
  }
  
  const conflictCount = courseConflicts.length;
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <BookOpen className="h-4 w-4 text-uofa-green" />
        <span className="text-sm font-semibold">Courses</span>
        {conflictCount > 0 ? (
          <Badge variant="destructive" className="text-xs h-5 px-2">
            {conflictCount} conflict{conflictCount !== 1 ? 's' : ''}
          </Badge>
        ) : (
          <Badge className="bg-green-100 text-green-700 text-xs h-5 px-2">
            All clear
          </Badge>
        )}
        <Button 
          onClick={() => loadProgramData()}
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-xs ml-auto"
        >
          <RefreshCw className="h-3 w-3" />
        </Button>
      </div>
      
      {/* Show all conflicts */}
      {courseConflicts.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {courseConflicts.map((conflict, i) => (
            <span 
              key={i}
              className="text-xs px-2.5 py-1.5 bg-red-50 text-red-700 rounded border border-red-200 flex items-center gap-1.5"
            >
              <XCircle className="h-3.5 w-3.5 flex-shrink-0" />
              <span>{conflict.courseId}: {conflict.details || conflict.reason}</span>
            </span>
          ))}
        </div>
      )}
      
      {/* Show exact courses per study term */}
      {conflictCount === 0 && (
        <div className="space-y-2">
          {courseSchedules.slice(0, 8).map(schedule => (
            <div 
              key={schedule.termNumber}
              className="px-2.5 py-1.5 bg-gray-50 rounded border border-gray-200"
            >
              <div className="text-xs font-semibold text-gray-700 mb-1">
                S{schedule.termNumber}: {schedule.requiredCourses.length} course{schedule.requiredCourses.length !== 1 ? 's' : ''}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {schedule.requiredCourses.map(course => (
                  <span 
                    key={course.id}
                    className="text-xs px-2 py-0.5 bg-white text-gray-700 rounded border border-gray-300"
                  >
                    {course.id}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
