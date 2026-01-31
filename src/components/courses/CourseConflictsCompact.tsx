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
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Loading courses...</span>
      </div>
    );
  }
  
  if (courseSchedules.length === 0) {
    return (
      <div className="flex items-center gap-2">
        <BookOpen className="h-3.5 w-3.5 text-gray-400" />
        <span className="text-xs text-gray-500">No course data</span>
        {programId && (
          <Button 
            onClick={() => loadProgramData()}
            variant="ghost"
            size="sm"
            className="h-5 px-2 text-[10px]"
          >
            <RefreshCw className="h-2.5 w-2.5 mr-1" />
            Load
          </Button>
        )}
      </div>
    );
  }
  
  const conflictCount = courseConflicts.length;
  
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <BookOpen className="h-3.5 w-3.5 text-uofa-green" />
        <span className="text-xs font-medium">Courses</span>
        {conflictCount > 0 ? (
          <Badge variant="destructive" className="text-[10px] h-4 px-1">
            {conflictCount} conflict{conflictCount !== 1 ? 's' : ''}
          </Badge>
        ) : (
          <Badge className="bg-green-100 text-green-700 text-[10px] h-4 px-1">
            All clear
          </Badge>
        )}
        <Button 
          onClick={() => loadProgramData()}
          variant="ghost"
          size="sm"
          className="h-5 px-1.5 text-[10px] ml-auto"
        >
          <RefreshCw className="h-2.5 w-2.5" />
        </Button>
      </div>
      
      {/* Show all conflicts */}
      {courseConflicts.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {courseConflicts.map((conflict, i) => (
            <span 
              key={i}
              className="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-700 rounded border border-red-100 flex items-center gap-1"
            >
              <XCircle className="h-2.5 w-2.5" />
              {conflict.courseId}: {conflict.details || conflict.reason}
            </span>
          ))}
        </div>
      )}
      
      {/* Summary of scheduled courses per term */}
      {conflictCount === 0 && (
        <div className="flex flex-wrap gap-1">
          {courseSchedules.slice(0, 8).map(schedule => (
            <span 
              key={schedule.termNumber}
              className="text-[10px] px-1.5 py-0.5 bg-gray-50 text-gray-600 rounded border border-gray-200"
            >
              S{schedule.termNumber}: {schedule.requiredCourses.length} courses
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
