import { TermPlacement, Course, ConstraintViolation, isSemesterBefore, formatTerm, formatSemester } from '@/lib/types';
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
 * Check prerequisite constraints
 * Courses must have their prerequisites completed in earlier terms
 */
export function checkPrerequisites(
  placements: TermPlacement[],
  coursesByTerm: Map<number, Course[]>
): ConstraintViolation[] {
  const violations: ConstraintViolation[] = [];
  
  for (const placement of placements) {
    if (placement.term.type !== 'study') continue;
    
    const courses = coursesByTerm.get(placement.term.number) || [];
    
    for (const course of courses) {
      for (const prereq of course.prerequisites) {
        if (prereq.type === 'required') {
          // All courses in the list are required
          for (const prereqId of prereq.courses) {
            const prereqPlacement = findCourseTermPlacement(prereqId, coursesByTerm, placements);
            
            if (prereqPlacement && !isSemesterBefore(prereqPlacement.semester, placement.semester)) {
              violations.push({
                id: `prereq-${course.id}-${prereqId}`,
                type: 'error',
                rule: 'prerequisite',
                message: `${course.id} requires ${prereqId} to be completed first`,
                details: `${course.name} has prerequisite ${prereqId}, but ${prereqId} is scheduled in ${formatSemester(prereqPlacement.semester)} which is not before ${formatTerm(placement.term)} in ${formatSemester(placement.semester)}`,
                affectedTermIds: [placement.id, prereqPlacement.id],
                waivable: false
              });
            }
          }
        } else if (prereq.type === 'one_of') {
          // At least one course from the list must be completed before
          const anyCompleted = prereq.courses.some(prereqId => {
            const prereqPlacement = findCourseTermPlacement(prereqId, coursesByTerm, placements);
            return prereqPlacement && isSemesterBefore(prereqPlacement.semester, placement.semester);
          });
          
          if (!anyCompleted && prereq.courses.length > 0) {
            // Find any placement to reference
            const prereqPlacements = prereq.courses
              .map(id => findCourseTermPlacement(id, coursesByTerm, placements))
              .filter((p): p is TermPlacement => p !== null);
            
            violations.push({
              id: `prereq-oneof-${course.id}-${prereq.courses.join('-')}`,
              type: 'error',
              rule: 'prerequisite',
              message: `${course.id} requires one of: ${prereq.courses.join(' or ')}`,
              details: `${course.name} requires at least one of ${prereq.courses.join(', ')} to be completed before ${formatSemester(placement.semester)}`,
              affectedTermIds: [placement.id, ...prereqPlacements.map(p => p.id)],
              waivable: false
            });
          }
        }
      }
    }
  }
  
  return violations;
}
