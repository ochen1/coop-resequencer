'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { AlertCircle, BookOpen, CheckCircle2, XCircle, RefreshCw, Loader2 } from 'lucide-react';
import { CourseSchedule, CourseConflict, formatSemester } from '@/lib/types';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { cn } from '@/lib/utils';

export function CourseSchedulePanel() {
  const { 
    courseSchedules, 
    courseConflicts, 
    selectedDiscipline,
    isLoadingCourses,
    loadProgramData,
    programId
  } = useSequenceStore();
  
  if (!selectedDiscipline) {
    return (
      <div className="text-center py-8 text-gray-500">
        <BookOpen className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">Select a discipline to view course schedule.</p>
      </div>
    );
  }
  
  if (isLoadingCourses) {
    return (
      <div className="text-center py-8">
        <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-uofa-green" />
        <p className="text-sm text-gray-500">Loading course data from UofA catalog...</p>
        <p className="text-xs text-gray-400 mt-1">This may take a moment (data is cached permanently)</p>
      </div>
    );
  }
  
  if (courseSchedules.length === 0) {
    return (
      <div className="text-center py-8">
        <BookOpen className="h-8 w-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm text-gray-500 mb-3">
          {programId 
            ? 'Course data not loaded yet.' 
            : 'No program data available for this discipline.'
          }
        </p>
        {programId && (
          <Button 
            onClick={() => loadProgramData()}
            variant="outline"
            size="sm"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Load Course Data
          </Button>
        )}
      </div>
    );
  }
  
  const conflictCount = courseConflicts.length;
  const unavailableCount = courseConflicts.filter(c => c.reason === 'unavailable').length;
  const prereqIssues = courseConflicts.filter(c => c.reason === 'prereq_not_met').length;
  
  return (
    <div>
      {/* Header with refresh button */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-uofa-green" />
          <span className="font-medium">Course Schedule</span>
          {conflictCount > 0 ? (
            <Badge variant="destructive" className="text-xs">
              {conflictCount} issue{conflictCount !== 1 ? 's' : ''}
            </Badge>
          ) : (
            <Badge className="bg-uofa-green text-white text-xs">
              All clear
            </Badge>
          )}
        </div>
        <Button 
          onClick={() => loadProgramData()}
          variant="ghost"
          size="sm"
          className="h-7 px-2"
        >
          <RefreshCw className="h-3 w-3" />
        </Button>
      </div>
      
      {/* Summary */}
      {conflictCount > 0 && (
        <div className="mb-4 p-3 bg-destructive/10 rounded-lg text-sm">
          <div className="flex items-center gap-2 font-medium text-destructive mb-1">
            <AlertCircle className="h-4 w-4" />
            Course Conflicts Detected
          </div>
          <ul className="text-gray-600 text-xs space-y-1 ml-6">
            {unavailableCount > 0 && (
              <li>{unavailableCount} course(s) not offered in scheduled term</li>
            )}
            {prereqIssues > 0 && (
              <li>{prereqIssues} prerequisite issue(s)</li>
            )}
          </ul>
        </div>
      )}
      
      <ScrollArea className="max-h-80">
        <div className="space-y-4">
          {courseSchedules.map((schedule) => (
            <TermScheduleCard key={schedule.termNumber} schedule={schedule} />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

interface TermScheduleCardProps {
  schedule: CourseSchedule;
}

function TermScheduleCard({ schedule }: TermScheduleCardProps) {
  const hasConflicts = schedule.conflicts.length > 0;
  
  return (
    <div className={cn(
      'border rounded-lg p-3',
      hasConflicts ? 'border-destructive/50 bg-destructive/5' : 'border-gray-200'
    )}>
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-medium text-sm">
          Study {schedule.termNumber}
        </h4>
        <span className="text-xs text-gray-500">
          {formatSemester(schedule.semester)}
        </span>
      </div>
      
      {/* Required Courses */}
      <div className="space-y-1">
        {schedule.requiredCourses.map(course => {
          const conflict = schedule.conflicts.find(c => c.courseId === course.id);
          
          return (
            <div 
              key={course.id}
              className={cn(
                'flex items-center gap-2 text-xs py-1 px-2 rounded',
                conflict ? 'bg-destructive/10 text-destructive' : 'text-gray-700'
              )}
            >
              {conflict ? (
                <XCircle className="h-3 w-3 flex-shrink-0" />
              ) : (
                <CheckCircle2 className="h-3 w-3 text-uofa-green flex-shrink-0" />
              )}
              <span className="font-medium">{course.id}</span>
              <span className="text-gray-500 truncate">{course.name}</span>
            </div>
          );
        })}
        
        {/* Electives */}
        {schedule.electivePlaceholders.map((elective, idx) => (
          <div 
            key={`elective-${idx}`}
            className="flex items-center gap-2 text-xs py-1 px-2 text-gray-500 italic"
          >
            <span className="h-3 w-3 flex-shrink-0" />
            <span>{elective}</span>
          </div>
        ))}
        
        {/* Show placeholder if no courses */}
        {schedule.requiredCourses.length === 0 && schedule.electivePlaceholders.length === 0 && (
          <p className="text-xs text-gray-400 italic py-2">No course data available</p>
        )}
      </div>
      
      {/* Conflict Details */}
      {hasConflicts && (
        <div className="mt-2 pt-2 border-t border-destructive/20">
          {schedule.conflicts.map((conflict, idx) => (
            <p key={idx} className="text-xs text-destructive">
              {conflict.details}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
