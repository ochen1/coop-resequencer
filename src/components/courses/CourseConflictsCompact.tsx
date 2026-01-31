'use client';

import { useState } from 'react';
import { BookOpen, AlertCircle, CheckCircle2, XCircle, RefreshCw, Loader2, ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Course } from '@/lib/types';

export function CourseConflictsCompact() {
  const { 
    courseSchedules, 
    courseConflicts, 
    selectedDiscipline,
    isLoadingCourses,
    loadProgramData,
    programId,
    placements,
    allCourses,
    startYear
  } = useSequenceStore();
  
  const [hoveredCourseId, setHoveredCourseId] = useState<string | null>(null);
  
  // Helper to get full semester label (e.g., "Fall 2023")
  const getSemesterLabel = (year: number, season: string) => {
    const seasonMap: Record<string, string> = { fall: 'Fall', winter: 'Winter', summer: 'Summer' };
    // Calculate actual calendar year from startYear and semester year
    const calendarYear = startYear + year - 1;
    return `${seasonMap[season] || season} ${calendarYear}`;
  };
  
  // Helper to find which semester a prerequisite course is scheduled
  const findPrereqSemester = (prereqCourseId: string): string | null => {
    // Look through all course schedules to find where this prerequisite is scheduled
    for (const schedule of courseSchedules) {
      const foundCourse = schedule.requiredCourses.find(c => c.id === prereqCourseId);
      if (foundCourse) {
        return getSemesterLabel(schedule.semester.year, schedule.semester.season);
      }
    }
    return null;
  };
  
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
        <div className="flex gap-3 overflow-x-auto pb-2">
          {courseSchedules.slice(0, 8).map(schedule => (
            <div 
              key={schedule.termNumber}
              className="flex-shrink-0 px-3 py-2 bg-gray-50 rounded border border-gray-200 min-w-max"
            >
              <div className="text-xs font-semibold text-gray-700 mb-2 whitespace-nowrap">
                S{schedule.termNumber}
              </div>
              <div className="space-y-1">
                {schedule.requiredCourses.map(course => {
                  const isHovered = hoveredCourseId === course.id;
                  const hasPrereqs = course.prerequisites && course.prerequisites.length > 0;
                  const prereqSemesters = hasPrereqs 
                    ? course.prerequisites.flatMap(prereq => 
                        prereq.courses.map(courseId => ({
                          id: courseId,
                          semester: findPrereqSemester(courseId)
                        }))
                      )
                    : [];
                  
                  return (
                    <div
                      key={course.id}
                      className="relative group"
                      onMouseEnter={() => setHoveredCourseId(course.id)}
                      onMouseLeave={() => setHoveredCourseId(null)}
                    >
                      <div 
                        className="text-xs px-2 py-1 bg-white text-gray-700 rounded border border-gray-300 whitespace-nowrap cursor-help hover:border-uofa-green hover:bg-green-50 transition-colors"
                      >
                        {course.id}
                      </div>
                      
                      {/* Tooltip on hover */}
                      {isHovered && hasPrereqs && (
                        <div className="absolute bottom-full left-0 mb-2 w-64 bg-gray-900 text-white text-xs rounded shadow-lg p-2 z-50">
                          <div className="font-semibold mb-1.5">Prerequisites:</div>
                          <div className="space-y-1">
                            {prereqSemesters.map((prereq, i) => (
                              <div key={i} className="flex items-center justify-between">
                                <span>{prereq.id}</span>
                                {prereq.semester ? (
                                  <span className="ml-2 px-1.5 py-0.5 bg-green-600 rounded text-green-100 font-medium">
                                    ✓ {prereq.semester}
                                  </span>
                                ) : (
                                  <span className="ml-2 px-1.5 py-0.5 bg-red-600 rounded text-red-100 font-medium">
                                    ✗ Not scheduled
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                          {/* Tooltip arrow */}
                          <div className="absolute top-full left-4 w-2 h-2 bg-gray-900 transform rotate-45"></div>
                        </div>
                      )}
                      
                      {/* Tooltip for no prerequisites */}
                      {isHovered && !hasPrereqs && (
                        <div className="absolute bottom-full left-0 mb-2 w-48 bg-gray-900 text-white text-xs rounded shadow-lg p-2 z-50">
                          <div className="font-semibold">No prerequisites</div>
                          {/* Tooltip arrow */}
                          <div className="absolute top-full left-4 w-2 h-2 bg-gray-900 transform rotate-45"></div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
