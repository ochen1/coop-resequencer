import { TermPlacement, Course, Corequisite, ConstraintViolation, compareSemesters, formatTerm, formatSemester } from '@/lib/types';
import { normalizeCourseId } from '@/lib/scraper';

/**
 * Find which study term a course belongs to
 */
function findCourseTermPlacement(
  courseId: string,
  coursesByTerm: Map<number, Course[]>,
  placements: TermPlacement[]
): TermPlacement | null {
  const normalizedId = normalizeCourseId(courseId);
  for (const [termNumber, courses] of coursesByTerm) {
    if (courses.some(c => c.id === normalizedId)) {
      return placements.find(p => p.term.type === 'study' && p.term.number === termNumber) || null;
    }
  }
  return null;
}

/**
 * Check if a corequisite is satisfied (taken in same term or earlier)
 */
function isCoreqSatisfied(
  coreqId: string,
  currentPlacement: TermPlacement,
  coursesByTerm: Map<number, Course[]>,
  placements: TermPlacement[]
): { satisfied: boolean; coreqPlacement: TermPlacement | null } {
  const coreqPlacement = findCourseTermPlacement(coreqId, coursesByTerm, placements);
  
  if (!coreqPlacement) {
    // Corequisite not scheduled - treat as satisfied (may be external course)
    return { satisfied: true, coreqPlacement: null };
  }
  
  const comparison = compareSemesters(coreqPlacement.semester, currentPlacement.semester);
  // Corequisite must be same term (0) or earlier (<0)
  return { satisfied: comparison <= 0, coreqPlacement };
}

/**
 * Check corequisite constraints
 * Now supports both 'required' (all must be satisfied) and 'one_of' (at least one) types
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
      for (const coreq of course.corequisites) {
        if (coreq.type === 'required') {
          // All courses in this requirement must be satisfied
          for (const coreqId of coreq.courses) {
            const { satisfied, coreqPlacement } = isCoreqSatisfied(
              coreqId, placement, coursesByTerm, placements
            );
            
            if (!satisfied && coreqPlacement) {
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
        } else if (coreq.type === 'one_of') {
          // At least one course must be satisfied
          const results = coreq.courses.map(coreqId => ({
            coreqId,
            ...isCoreqSatisfied(coreqId, placement, coursesByTerm, placements)
          }));
          
          const anySatisfied = results.some(r => r.satisfied);
          
          if (!anySatisfied) {
            // Find the "closest" failing corequisite for the error message
            const failingCoreqs = results.filter(r => !r.satisfied && r.coreqPlacement);
            const coreqList = coreq.courses.join(' or ');
            
            if (failingCoreqs.length > 0) {
              const firstFailing = failingCoreqs[0];
              violations.push({
                id: `coreq-${course.id}-oneof-${coreq.courses.join('-')}`,
                type: 'error',
                rule: 'corequisite',
                message: `${course.id} requires one of: ${coreqList}`,
                details: `${course.name} requires at least one of (${coreqList}) to be taken in the same term or earlier. None are currently satisfied.`,
                affectedTermIds: [placement.id, ...(firstFailing.coreqPlacement ? [firstFailing.coreqPlacement.id] : [])],
                waivable: false
              });
            }
          }
        }
      }
    }
  }
  
  return violations;
}
