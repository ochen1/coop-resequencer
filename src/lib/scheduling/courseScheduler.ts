import {
  Course,
  TermPlacement,
  Semester,
  PrerequisiteGraph,
  PrerequisiteNode,
  CourseSchedule,
  CourseConflict,
  compareSemesters,
  isSemesterBefore,
  isStudyTerm,
} from '@/lib/types';
import { normalizeCourseId } from '@/lib/scraper';

/**
 * Build a prerequisite graph for a set of courses
 */
export function buildPrerequisiteGraph(
  courses: Course[],
  placements: TermPlacement[],
  coursesByTerm: Map<number, Course[]>
): PrerequisiteGraph {
  const nodes = new Map<string, PrerequisiteNode>();
  const roots: string[] = [];
  const leaves: string[] = [];
  
  // First pass: create all nodes
  for (const course of courses) {
    // Find which term this course is in
    let termNumber: number | null = null;
    let semester: Semester | null = null;
    
    for (const [tn, termCourses] of coursesByTerm) {
      if (termCourses.some(c => c.id === course.id)) {
        termNumber = tn;
        const placement = placements.find(p => isStudyTerm(p.term) && p.term.number === tn);
        semester = placement?.semester || null;
        break;
      }
    }
    
    const prereqIds = course.prerequisites.flatMap(p => p.courses);
    
    nodes.set(course.id, {
      courseId: course.id,
      courseName: course.name,
      termNumber,
      semester,
      prerequisites: prereqIds,
      dependents: [],
      depth: 0,
      status: semester ? 'scheduled' : 'missing'
    });
  }
  
  // Second pass: build dependent relationships and calculate depths
  for (const [courseId, node] of nodes) {
    for (const prereqId of node.prerequisites) {
      const normalizedPrereqId = normalizeCourseId(prereqId);
      const prereqNode = nodes.get(normalizedPrereqId);
      if (prereqNode) {
        prereqNode.dependents.push(courseId);
      }
    }
    
    // Calculate depth
    node.depth = calculateDepth(courseId, nodes, new Set());
    
    // Identify roots (no prereqs) and leaves (no dependents)
    if (node.prerequisites.length === 0) {
      roots.push(courseId);
    }
  }
  
  // Third pass: check for conflicts based on semester ordering
  for (const [courseId, node] of nodes) {
    if (node.status === 'scheduled' && node.semester) {
      // Check if any prerequisite is scheduled at or after this course
      for (const prereqId of node.prerequisites) {
        const normalizedPrereqId = normalizeCourseId(prereqId);
        const prereqNode = nodes.get(normalizedPrereqId);
        if (prereqNode) {
          if (prereqNode.status === 'missing') {
            // Prereq is missing - this is a conflict
            node.status = 'conflict';
            break;
          } else if (prereqNode.semester) {
            // Check if prereq is scheduled before this course
            if (!isSemesterBefore(prereqNode.semester, node.semester)) {
              node.status = 'conflict';
              break;
            }
          }
        }
      }
    }
  }
  
  // Fourth pass: identify leaves (after dependents are set)
  for (const [courseId, node] of nodes) {
    if (node.dependents.length === 0) {
      leaves.push(courseId);
    }
  }
  
  // Calculate max depth
  let maxDepth = 0;
  for (const node of nodes.values()) {
    maxDepth = Math.max(maxDepth, node.depth);
  }
  
  return { nodes, roots, leaves, maxDepth };
}

/**
 * Calculate the depth of a course in the prerequisite tree
 */
function calculateDepth(
  courseId: string,
  nodes: Map<string, PrerequisiteNode>,
  visited: Set<string>
): number {
  if (visited.has(courseId)) {
    return 0; // Cycle detected, break recursion
  }
  
  const node = nodes.get(courseId);
  if (!node || node.prerequisites.length === 0) {
    return 0;
  }
  
  visited.add(courseId);
  
  let maxPrereqDepth = 0;
  for (const prereqId of node.prerequisites) {
    const normalizedPrereqId = normalizeCourseId(prereqId);
    const prereqNode = nodes.get(normalizedPrereqId);
    if (prereqNode) {
      const depth = calculateDepth(normalizedPrereqId, nodes, visited);
      maxPrereqDepth = Math.max(maxPrereqDepth, depth + 1);
    }
  }
  
  visited.delete(courseId);
  return maxPrereqDepth;
}

/**
 * Get all prerequisite chains for a course
 */
export function getPrerequisiteChain(
  courseId: string,
  graph: PrerequisiteGraph,
  visited: Set<string> = new Set()
): string[][] {
  if (visited.has(courseId)) {
    return []; // Cycle protection
  }
  
  const node = graph.nodes.get(courseId);
  if (!node || node.prerequisites.length === 0) {
    return [[courseId]];
  }
  
  visited.add(courseId);
  const chains: string[][] = [];
  
  for (const prereqId of node.prerequisites) {
    const normalizedPrereqId = normalizeCourseId(prereqId);
    const prereqChains = getPrerequisiteChain(normalizedPrereqId, graph, visited);
    for (const chain of prereqChains) {
      chains.push([...chain, courseId]);
    }
  }
  
  visited.delete(courseId);
  
  if (chains.length === 0) {
    return [[courseId]];
  }
  
  return chains;
}

/**
 * Check if all prerequisites for a course are met in prior semesters
 */
export function checkPrerequisitesMet(
  course: Course,
  targetSemester: Semester,
  coursesByTerm: Map<number, Course[]>,
  placements: TermPlacement[]
): { met: boolean; missing: string[]; conflicts: CourseConflict[] } {
  const missing: string[] = [];
  const conflicts: CourseConflict[] = [];
  
  for (const prereq of course.prerequisites) {
    if (prereq.type === 'required') {
      // All courses must be completed before
      for (const prereqId of prereq.courses) {
        const prereqInfo = findCourseInPlacements(prereqId, coursesByTerm, placements);
        
        if (!prereqInfo) {
          missing.push(prereqId);
        } else if (!isSemesterBefore(prereqInfo.semester, targetSemester)) {
          conflicts.push({
            courseId: prereqId,
            courseName: prereqInfo.course?.name || prereqId,
            reason: 'prereq_not_met',
            details: `${prereqId} is scheduled in ${formatSemesterShort(prereqInfo.semester)}, which is not before ${formatSemesterShort(targetSemester)}`,
            termId: prereqInfo.placementId
          });
        }
      }
    } else if (prereq.type === 'one_of') {
      // At least one must be completed before
      const anyMet = prereq.courses.some(prereqId => {
        const prereqInfo = findCourseInPlacements(prereqId, coursesByTerm, placements);
        return prereqInfo && isSemesterBefore(prereqInfo.semester, targetSemester);
      });
      
      if (!anyMet) {
        missing.push(`one of: ${prereq.courses.join(' or ')}`);
      }
    }
  }
  
  return {
    met: missing.length === 0 && conflicts.length === 0,
    missing,
    conflicts
  };
}

/**
 * Find a course's placement in the sequence
 */
function findCourseInPlacements(
  courseId: string,
  coursesByTerm: Map<number, Course[]>,
  placements: TermPlacement[]
): { semester: Semester; placementId: string; course: Course | null } | null {
  const normalizedId = normalizeCourseId(courseId);
  for (const [termNumber, courses] of coursesByTerm) {
    const course = courses.find(c => c.id === normalizedId);
    if (course) {
      const placement = placements.find(p => isStudyTerm(p.term) && p.term.number === termNumber);
      if (placement) {
        return {
          semester: placement.semester,
          placementId: placement.id,
          course
        };
      }
    }
  }
  return null;
}

function formatSemesterShort(semester: Semester): string {
  return `Y${semester.year} ${semester.season.charAt(0).toUpperCase()}${semester.season.slice(1)}`;
}

/**
 * Generate course schedules for all study terms
 */
export function generateCourseSchedules(
  placements: TermPlacement[],
  coursesByTerm: Map<number, Course[]>,
  allCourses: Map<string, Course>
): CourseSchedule[] {
  const schedules: CourseSchedule[] = [];
  
  for (const placement of placements) {
    if (!isStudyTerm(placement.term)) continue;
    
    const termNumber = placement.term.number;
    const termCourses = coursesByTerm.get(termNumber) || [];
    
    const requiredCourses: Course[] = [];
    const electivePlaceholders: string[] = [];
    const conflicts: CourseConflict[] = [];
    let allPrereqsMet = true;
    
    for (const programCourse of termCourses) {
      // Normalize course ID for lookup
      const normalizedId = normalizeCourseId(programCourse.id);
      const course = allCourses.get(normalizedId);
      
      if (!course) {
        // Course data not loaded yet
        if (programCourse.id === 'ELECTIVE' || programCourse.id.includes('Elective')) {
          electivePlaceholders.push(programCourse.name || programCourse.id);
        } else {
          electivePlaceholders.push(programCourse.id);
        }
        continue;
      }
      
      requiredCourses.push(course);
      
      // Check term availability
      if (course.offeredTerms.length > 0 && !course.offeredTerms.includes(placement.semester.season)) {
        conflicts.push({
          courseId: course.id,
          courseName: course.name,
          reason: 'unavailable',
          details: `${course.id} is not offered in ${placement.semester.season} (available: ${course.offeredTerms.join(', ')})`,
          termId: placement.id
        });
        allPrereqsMet = false;
      }
      
      // Check prerequisites
      const prereqCheck = checkPrerequisitesMet(course, placement.semester, coursesByTerm, placements);
      if (!prereqCheck.met) {
        allPrereqsMet = false;
        // Fix courseId in conflicts to be the dependent course, not the prerequisite
        for (const conflict of prereqCheck.conflicts) {
          conflicts.push({
            ...conflict,
            courseId: course.id,  // Use the dependent course ID
            courseName: course.name,
            details: `Prerequisite ${conflict.courseId}: ${conflict.details}`
          });
        }
        
        for (const missing of prereqCheck.missing) {
          conflicts.push({
            courseId: course.id,
            courseName: course.name,
            reason: 'prereq_not_met',
            details: `Missing prerequisite: ${missing}`,
            termId: placement.id
          });
        }
      }
      
      // Check corequisites (now with OR support)
      for (const coreq of course.corequisites) {
        if (coreq.type === 'required') {
          // All corequisites must be satisfied
          for (const coreqId of coreq.courses) {
            const coreqInfo = findCourseInPlacements(coreqId, coursesByTerm, placements);
            if (coreqInfo && compareSemesters(coreqInfo.semester, placement.semester) > 0) {
              conflicts.push({
                courseId: course.id,
                courseName: course.name,
                reason: 'coreq_not_met',
                details: `Corequisite ${coreqId} is scheduled after this term`,
                termId: placement.id
              });
              allPrereqsMet = false;
            }
          }
        } else if (coreq.type === 'one_of') {
          // At least one corequisite must be satisfied
          const satisfied = coreq.courses.some(coreqId => {
            const coreqInfo = findCourseInPlacements(coreqId, coursesByTerm, placements);
            // Satisfied if not scheduled (external) or scheduled same/earlier
            return !coreqInfo || compareSemesters(coreqInfo.semester, placement.semester) <= 0;
          });
          
          if (!satisfied) {
            conflicts.push({
              courseId: course.id,
              courseName: course.name,
              reason: 'coreq_not_met',
              details: `One of (${coreq.courses.join(', ')}) required as corequisite`,
              termId: placement.id
            });
            allPrereqsMet = false;
          }
        }
      }
    }
    
    schedules.push({
      termNumber,
      semester: placement.semester,
      requiredCourses,
      electivePlaceholders,
      conflicts,
      allPrereqsMet
    });
  }
  
  return schedules.sort((a, b) => compareSemesters(a.semester, b.semester));
}

/**
 * Get all courses with conflicts
 */
export function getConflictedCourses(schedules: CourseSchedule[]): CourseConflict[] {
  const conflicts: CourseConflict[] = [];
  for (const schedule of schedules) {
    conflicts.push(...schedule.conflicts);
  }
  return conflicts;
}

/**
 * Get courses that are unavailable in their scheduled term
 */
export function getUnavailableCourses(schedules: CourseSchedule[]): CourseConflict[] {
  return getConflictedCourses(schedules).filter(c => c.reason === 'unavailable');
}

/**
 * Get courses with unmet prerequisites
 */
export function getPrereqConflicts(schedules: CourseSchedule[]): CourseConflict[] {
  return getConflictedCourses(schedules).filter(c => c.reason === 'prereq_not_met');
}
