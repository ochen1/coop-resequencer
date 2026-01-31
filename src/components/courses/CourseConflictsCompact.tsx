'use client';

import { useState, useEffect, useRef } from 'react';
import { BookOpen, AlertCircle, CheckCircle2, XCircle, RefreshCw, Loader2, ChevronDown, ExternalLink, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSequenceStore } from '@/lib/store/sequenceStore';
import { Course, Prerequisite, Corequisite, Semester, CourseConflict } from '@/lib/types';
import { buildCourseUrl, normalizeCourseId } from '@/lib/scraper';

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
  const [stickyTooltipCourseId, setStickyTooltipCourseId] = useState<string | null>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  
  // Close sticky tooltip when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node)) {
        setStickyTooltipCourseId(null);
      }
    }
    
    if (stickyTooltipCourseId) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [stickyTooltipCourseId]);
  
  // Helper to get full semester label (e.g., "Fall 2023")
  const getSemesterLabel = (year: number, season: string) => {
    const seasonMap: Record<string, string> = { fall: 'Fall', winter: 'Winter', summer: 'Summer' };
    // Calculate actual calendar year from startYear and semester year
    const calendarYear = startYear + year - 1;
    return `${seasonMap[season] || season} ${calendarYear}`;
  };
  
  // Helper to find which semester a prerequisite/corequisite course is scheduled
  const findCourseSemester = (courseId: string): { semester: string; termNumber: number } | null => {
    const normalizedId = normalizeCourseId(courseId);
    for (const schedule of courseSchedules) {
      const foundCourse = schedule.requiredCourses.find(c => c.id === normalizedId);
      if (foundCourse) {
        return {
          semester: getSemesterLabel(schedule.semester.year, schedule.semester.season),
          termNumber: schedule.termNumber
        };
      }
    }
    return null;
  };
  
  // Check if a prerequisite/corequisite group is satisfied
  const isGroupSatisfied = (
    group: Prerequisite | Corequisite, 
    currentTermNumber: number,
    isCorequisite: boolean = false
  ): { satisfied: boolean; satisfiedCourse: { id: string; semester: string } | null } => {
    // Defensive check for malformed data
    if (!group || !group.courses || !Array.isArray(group.courses)) {
      return { satisfied: false, satisfiedCourse: null };
    }
    
    for (const courseId of group.courses) {
      const courseInfo = findCourseSemester(courseId);
      if (courseInfo) {
        // For prerequisites: must be in an earlier term
        // For corequisites: can be in same term or earlier
        const isValidTiming = isCorequisite 
          ? courseInfo.termNumber <= currentTermNumber
          : courseInfo.termNumber < currentTermNumber;
        
        if (isValidTiming) {
          return { 
            satisfied: true, 
            satisfiedCourse: { id: courseId, semester: courseInfo.semester }
          };
        }
      }
    }
    return { satisfied: false, satisfiedCourse: null };
  };
  
  // Legacy helper for backward compatibility
  const findPrereqSemester = (prereqCourseId: string): string | null => {
    const info = findCourseSemester(prereqCourseId);
    return info ? info.semester : null;
  };
  
  // Check if a course has conflicts in a given schedule
  const getCourseConflicts = (courseId: string, schedule: typeof courseSchedules[0]): CourseConflict[] => {
    const normalizedId = normalizeCourseId(courseId);
    return schedule.conflicts.filter(c => normalizeCourseId(c.courseId) === normalizedId);
  };
  
  // Check if a course has any conflicts
  const hasCourseConflict = (courseId: string, schedule: typeof courseSchedules[0]): boolean => {
    const normalizedId = normalizeCourseId(courseId);
    return schedule.conflicts.some(c => normalizeCourseId(c.courseId) === normalizedId);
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
      
      {/* Show all conflicts as compact summary */}
      {courseConflicts.length > 0 && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-2.5 py-1.5">
          <span className="font-medium">{courseConflicts.length} issue{courseConflicts.length !== 1 ? 's' : ''}:</span>{' '}
          {courseConflicts.slice(0, 3).map(c => c.courseId).join(', ')}
          {courseConflicts.length > 3 && ` +${courseConflicts.length - 3} more`}
        </div>
      )}
      
      {/* Always show courses per study term - highlight conflicts */}
      <div className="flex gap-3 pb-2">
          {courseSchedules.slice(0, 8).map(schedule => (
            <div 
              key={schedule.termNumber}
              className="flex-shrink-0 px-3 py-2 bg-gray-50 rounded border border-gray-200 min-w-36"
            >
              <div className="text-xs font-semibold text-gray-700 mb-2 whitespace-nowrap">
                S{schedule.termNumber}
              </div>
              <div className="space-y-1">
                 {schedule.requiredCourses.map(course => {
                       const isHovered = hoveredCourseId === course.id;
                       const isSticky = stickyTooltipCourseId === course.id;
                       const shouldShowTooltip = isHovered || isSticky;
                       const hasPrereqs = course.prerequisites && course.prerequisites.length > 0;
                       const hasCoreqs = course.corequisites && course.corequisites.length > 0;
                       const hasAnyReqs = hasPrereqs || hasCoreqs;
                       const courseConflictsList = getCourseConflicts(course.id, schedule);
                       const hasConflict = courseConflictsList.length > 0;
                       
                       return (
                         <div
                           key={course.id}
                           className="relative group"
                           onMouseEnter={() => !isSticky && setHoveredCourseId(course.id)}
                           onMouseLeave={() => !isSticky && setHoveredCourseId(null)}
                         >
                           <div 
                             className={`text-xs px-2 py-1 rounded border whitespace-nowrap transition-colors ${
                               isSticky
                                 ? 'cursor-pointer bg-uofa-gold/20 border-uofa-gold text-gray-900 font-semibold'
                                 : hasConflict 
                                   ? 'bg-red-50 text-red-700 border-red-300 hover:border-red-500 hover:bg-red-100 cursor-help' 
                                   : 'bg-white text-gray-700 border-gray-300 hover:border-uofa-green hover:bg-green-50 cursor-help'
                             }`}
                             onClick={() => {
                               if (stickyTooltipCourseId === course.id) {
                                 setStickyTooltipCourseId(null);
                               } else {
                                 setStickyTooltipCourseId(course.id);
                               }
                             }}
                           >
                             {hasConflict && <XCircle className="h-3 w-3 inline mr-1 -mt-0.5" />}
                             {course.id}
                           </div>
                           
                           {/* Tooltip on hover or sticky - show conflicts if any */}
                            {shouldShowTooltip && (hasAnyReqs || hasConflict) && (
                              <div 
                                ref={isSticky ? tooltipRef : null}
                                className="absolute bottom-full left-0 mb-2 w-72 bg-gray-900 text-white text-xs rounded-lg shadow-xl p-3 z-50"
                              >
                                {/* Course header with link and close button */}
                                <div className="mb-3 pb-2 border-b border-gray-700 flex items-start justify-between">
                                  <a
                                    href={buildCourseUrl(course.id)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 text-uofa-gold hover:text-uofa-gold/80 transition-colors font-semibold"
                                  >
                                    {course.id}
                                    <ExternalLink className="h-3 w-3" />
                                  </a>
                                  {isSticky && (
                                    <button
                                      onClick={() => setStickyTooltipCourseId(null)}
                                      className="text-gray-400 hover:text-white transition-colors flex-shrink-0 -mt-0.5"
                                      title="Close tooltip"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                               {/* Prerequisites Section */}
                              {hasPrereqs && (
                                <div className="mb-3">
                                  <div className="font-semibold text-gray-300 uppercase tracking-wide text-[10px] mb-2">
                                    Prerequisites
                                  </div>
                                  <div className="space-y-2">
                                    {course.prerequisites.map((prereq, groupIdx) => {
                                      // Skip malformed prerequisite data
                                      if (!prereq || !prereq.courses || !Array.isArray(prereq.courses)) {
                                        return null;
                                      }
                                      const { satisfied, satisfiedCourse } = isGroupSatisfied(prereq, schedule.termNumber, false);
                                      
                                      if (prereq.type === 'one_of') {
                                        return (
                                          <div 
                                            key={groupIdx} 
                                            className={`rounded-md p-2 ${satisfied ? 'bg-green-900/40 border border-green-700/50' : 'bg-red-900/40 border border-red-700/50'}`}
                                          >
                                            <div className="flex items-center gap-1.5 mb-1">
                                              {satisfied ? (
                                                <CheckCircle2 className="h-3.5 w-3.5 text-green-400 flex-shrink-0" />
                                              ) : (
                                                <XCircle className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
                                              )}
                                              <span className="font-medium text-gray-200">One of:</span>
                                            </div>
                                            <div className="ml-5 text-gray-300">
                                              {prereq.courses.join(', ')}
                                            </div>
                                            {satisfied && satisfiedCourse && (
                                              <div className="ml-5 mt-1 text-green-400 text-[10px]">
                                                → {satisfiedCourse.id} ({satisfiedCourse.semester})
                                              </div>
                                            )}
                                            {!satisfied && (
                                              <div className="ml-5 mt-1 text-red-400 text-[10px]">
                                                (none scheduled)
                                              </div>
                                            )}
                                          </div>
                                        );
                                      } else {
                                        // Required type - show each course individually
                                        return (
                                          <div key={groupIdx} className="space-y-1">
                                            {prereq.courses.map((courseId, courseIdx) => {
                                              const courseInfo = findCourseSemester(courseId);
                                              const isSatisfied = courseInfo && courseInfo.termNumber < schedule.termNumber;
                                              
                                              return (
                                                <div 
                                                  key={courseIdx}
                                                  className={`rounded-md p-2 flex items-center justify-between ${isSatisfied ? 'bg-green-900/40 border border-green-700/50' : 'bg-red-900/40 border border-red-700/50'}`}
                                                >
                                                  <div className="flex items-center gap-1.5">
                                                    {isSatisfied ? (
                                                      <CheckCircle2 className="h-3.5 w-3.5 text-green-400 flex-shrink-0" />
                                                    ) : (
                                                      <XCircle className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
                                                    )}
                                                    <span className="text-gray-200">{courseId}</span>
                                                  </div>
                                                  {isSatisfied && courseInfo ? (
                                                    <span className="text-green-400 text-[10px]">
                                                      {courseInfo.semester}
                                                    </span>
                                                  ) : courseInfo ? (
                                                    <span className="text-amber-400 text-[10px]">
                                                      {courseInfo.semester} (same/later term)
                                                    </span>
                                                  ) : (
                                                    <span className="text-red-400 text-[10px]">
                                                      Not in program
                                                    </span>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        );
                                      }
                                    })}
                                  </div>
                                </div>
                              )}
                              
                              {/* Corequisites Section */}
                              {hasCoreqs && (
                                <div>
                                  <div className="font-semibold text-gray-300 uppercase tracking-wide text-[10px] mb-2">
                                    Corequisites
                                  </div>
                                  <div className="space-y-2">
                                    {course.corequisites.map((coreq, groupIdx) => {
                                      // Skip malformed corequisite data
                                      if (!coreq || !coreq.courses || !Array.isArray(coreq.courses)) {
                                        return null;
                                      }
                                      const { satisfied, satisfiedCourse } = isGroupSatisfied(coreq, schedule.termNumber, true);
                                      
                                      if (coreq.type === 'one_of') {
                                        return (
                                          <div 
                                            key={groupIdx} 
                                            className={`rounded-md p-2 ${satisfied ? 'bg-blue-900/40 border border-blue-700/50' : 'bg-amber-900/40 border border-amber-700/50'}`}
                                          >
                                            <div className="flex items-center gap-1.5 mb-1">
                                              {satisfied ? (
                                                <CheckCircle2 className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
                                              ) : (
                                                <AlertCircle className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
                                              )}
                                              <span className="font-medium text-gray-200">One of:</span>
                                            </div>
                                            <div className="ml-5 text-gray-300">
                                              {coreq.courses.join(', ')}
                                            </div>
                                            {satisfied && satisfiedCourse && (
                                              <div className="ml-5 mt-1 text-blue-400 text-[10px]">
                                                → {satisfiedCourse.id} ({satisfiedCourse.semester})
                                              </div>
                                            )}
                                            {!satisfied && (
                                              <div className="ml-5 mt-1 text-amber-400 text-[10px]">
                                                (none scheduled)
                                              </div>
                                            )}
                                          </div>
                                        );
                                      } else {
                                        // Required type - show each course individually
                                        return (
                                          <div key={groupIdx} className="space-y-1">
                                            {coreq.courses.map((courseId, courseIdx) => {
                                              const courseInfo = findCourseSemester(courseId);
                                              const isSatisfied = courseInfo && courseInfo.termNumber <= schedule.termNumber;
                                              
                                              return (
                                                <div 
                                                  key={courseIdx}
                                                  className={`rounded-md p-2 flex items-center justify-between ${isSatisfied ? 'bg-blue-900/40 border border-blue-700/50' : 'bg-amber-900/40 border border-amber-700/50'}`}
                                                >
                                                  <div className="flex items-center gap-1.5">
                                                    {isSatisfied ? (
                                                      <CheckCircle2 className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
                                                    ) : (
                                                      <AlertCircle className="h-3.5 w-3.5 text-amber-400 flex-shrink-0" />
                                                    )}
                                                    <span className="text-gray-200">{courseId}</span>
                                                  </div>
                                                  {isSatisfied && courseInfo ? (
                                                    <span className="text-blue-400 text-[10px]">
                                                      {courseInfo.termNumber === schedule.termNumber ? 'same term' : courseInfo.semester}
                                                    </span>
                                                  ) : courseInfo ? (
                                                    <span className="text-amber-400 text-[10px]">
                                                      {courseInfo.semester} (later term)
                                                    </span>
                                                  ) : (
                                                    <span className="text-amber-400 text-[10px]">
                                                      Not in program
                                                    </span>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        );
                                      }
                                    })}
                                  </div>
                                </div>
                              )}
                              
                              {/* Conflicts Section */}
                              {hasConflict && (
                                <div className={hasPrereqs || hasCoreqs ? 'mt-3 pt-3 border-t border-gray-700' : ''}>
                                  <div className="font-semibold text-red-400 uppercase tracking-wide text-[10px] mb-2">
                                    Issues
                                  </div>
                                  <div className="space-y-1">
                                    {courseConflictsList.map((conflict, idx) => (
                                      <div 
                                        key={idx}
                                        className="rounded-md p-2 bg-red-900/40 border border-red-700/50"
                                      >
                                        <div className="flex items-center gap-1.5">
                                          <XCircle className="h-3.5 w-3.5 text-red-400 flex-shrink-0" />
                                          <span className="text-red-300">{conflict.details || conflict.reason}</span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              
                              {/* Tooltip arrow */}
                              <div className="absolute top-full left-4 w-2 h-2 bg-gray-900 transform rotate-45 -mt-1"></div>
                            </div>
                          )}
                          
                           {/* Tooltip for no requirements and no conflicts */}
                           {shouldShowTooltip && !hasAnyReqs && !hasConflict && (
                             <div 
                               ref={isSticky ? tooltipRef : null}
                               className="absolute bottom-full left-0 mb-2 w-56 bg-gray-900 text-white text-xs rounded-lg shadow-xl p-2.5 z-50"
                             >
                               <div className="flex items-center justify-between gap-2">
                                 <div className="text-gray-300">No prerequisites or corequisites</div>
                                 {isSticky && (
                                   <button
                                     onClick={() => setStickyTooltipCourseId(null)}
                                     className="text-gray-400 hover:text-white transition-colors flex-shrink-0"
                                     title="Close tooltip"
                                   >
                                     <X className="h-3.5 w-3.5" />
                                   </button>
                                 )}
                               </div>
                               <a
                                 href={buildCourseUrl(course.id)}
                                 target="_blank"
                                 rel="noopener noreferrer"
                                 className="flex items-center gap-1.5 text-uofa-gold hover:text-uofa-gold/80 transition-colors text-[11px] mt-2"
                               >
                                 View in course catalog
                                 <ExternalLink className="h-3 w-3" />
                               </a>
                               {/* Tooltip arrow */}
                               <div className="absolute top-full left-4 w-2 h-2 bg-gray-900 transform rotate-45 -mt-1"></div>
                             </div>
                           )}
                        </div>
                      );
                    })}
              </div>
            </div>
          ))}
        </div>
    </div>
  );
}
