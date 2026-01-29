import { TermPlacement, Course, ConstraintViolation, compareSemesters, formatTerm, formatSemester } from '@/lib/types';

/**
 * Find which study term a course belongs to
 */
function findCourseTermPlacement(
  courseId: string,
  coursesByTerm: Map<number, Course[]>,
  placements: TermPlacement[]
): TermPlacement | null {
  for (const [termNumber, courses] of coursesByTerm) {
    if (courses.some(c => c.id === courseId)) {
      return placements.find(p => p.term.type === 'study' && p.term.number === termNumber) || null;
    }
  }
  return null;
}

/**
 * Check corequisite constraints
 * Corequisites must be taken in the same term or earlier
 */
export function checkCorequisites(
  placements: TermPlacement[],
  coursesByTerm: Map<number, Course[]>
): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  for (const placement of placements) {
    if (placement.term.type !== 'study') continue;
    
    const courses = coursesByTerm.get(placement.term.number) || [];
    
    for (const course of courses) {
      for (const coreqId of course.corequisites) {
        const coreqPlacement = findCourseTermPlacement(coreqId, coursesByTerm, placements);
        
        if (coreqPlacement) {
          const comparison = compareSemesters(coreqPlacement.semester, placement.semester);
          
          // Corequisite must be same term (0) or earlier (<0)
          if (comparison > 0) {
            violations.push({
              id: `coreq-${course.id}-${coreqId}`,
              type: 'error',
              rule: 'corequisite',
              message: `${course.id} requires ${coreqId} as a corequisite`,
              details: `${course.name} requires ${coreqId} to be taken in the same term or earlier, but ${coreqId} is scheduled for ${formatSemester(coreqPlacement.semester)} which is after ${formatTerm(placement.term)} in ${formatSemester(placement.semester)}`,
              affectedTermIds: [placement.id, coreqPlacement.id],
              waivable: false
            });
          }
        }
      }
    }
  }
  
  return violations;
}
