// ============================================
// Core Types for Co-op Resequencing Tool
// ============================================

// ---- Season and Semester Types ----

export type Season = 'fall' | 'winter' | 'summer';

export interface Semester {
  year: number;      // Academic year (2, 3, 4, 5)
  season: Season;
}

// ---- Term Types ----

export type TermType = 'study' | 'work';

export interface StudyTerm {
  type: 'study';
  number: number;    // Study term number (3-8 typically)
}

export interface WorkTerm {
  type: 'work';
  number: number;    // Work term number (1-5)
}

export interface GapTerm {
  type: 'gap';
  reason?: string;   // Optional reason for the gap
}

export type Term = StudyTerm | WorkTerm | GapTerm;

// ---- Term Placement ----

export interface TermPlacement {
  id: string;        // Unique ID for drag-drop
  term: Term;
  semester: Semester;
  isGap?: boolean;   // Convenience flag for gap semesters
}

// ---- Course Types ----

export interface Prerequisite {
  type: 'required' | 'one_of';
  courses: string[];  // Course IDs like "ECE-203"
}

export interface Corequisite {
  type: 'required' | 'one_of';
  courses: string[];  // Course IDs like "MATH-101"
}

export interface Course {
  id: string;               // e.g., "ECE-302"
  department: string;       // e.g., "ECE"
  number: string;           // e.g., "302"
  name: string;             // e.g., "Electronic Devices"
  units: number;
  description: string;
  prerequisites: Prerequisite[];
  corequisites: Corequisite[];  // Now supports OR logic
  offeredTerms: Season[];   // Inferred from history
  lastUpdated: string;      // ISO date string
}

// ---- Program Types ----

export interface ProgramCourse {
  courseId: string;
  name: string;
  required: boolean;
}

export interface ProgramTerm {
  termNumber: number;       // Study 3, Study 4, etc.
  termType: 'study' | 'work';
  semester: Semester;
  courses: ProgramCourse[]; // Courses in this term
}

export interface Program {
  id: string;               // e.g., "83925"
  name: string;             // Full program name
  shortName: string;        // Short display name
  discipline: string;       // Discipline category
  calendarUrl: string;      // Source URL
  terms: ProgramTerm[];
  lastUpdated: string;
}

// ---- Discipline (from default_sequences.json) ----

export interface DisciplineSequence {
  discipline: string;
  year_2: {
    fall: string;
    winter: string;
    summer: string;
  };
  year_3: {
    fall: string;
    winter: string;
    summer: string;
  };
  year_4: {
    fall: string;
    winter: string;
    summer: string;
  };
  year_5: {
    fall: string;
    winter: string;
    summer?: string;
  };
}

export interface DefaultSequencesData {
  document_info: {
    title: string;
    university: string;
    department: string;
    updated: string;
    website: string;
  };
  schedule_table: DisciplineSequence[];
  notes: string[];
}

// ---- Constraint Types ----

export type ConstraintSeverity = 'error' | 'warning';

export interface ConstraintViolation {
  id: string;
  type: ConstraintSeverity;
  rule: string;
  message: string;
  details?: string;
  affectedTermIds: string[];
  waivable: boolean;
}

export type ConstraintRule = 
  | 'prerequisite'
  | 'corequisite'
  | 'term_availability'
  | 'work_term_order'
  | 'consecutive_work_terms'
  | 'graduation_limit'
  | 'final_term_academic'
  | 'term_numbering'
  | 'course_conflict'
  | 'gap_limit';

// ---- Course Schedule Types ----

export interface CourseConflict {
  courseId: string;
  courseName: string;
  reason: 'unavailable' | 'prereq_not_met' | 'coreq_not_met';
  details: string;
  termId: string;
}

export interface CourseSchedule {
  termNumber: number;
  semester: Semester;
  requiredCourses: Course[];
  electivePlaceholders: string[];
  conflicts: CourseConflict[];
  allPrereqsMet: boolean;
}

export interface PrerequisiteNode {
  courseId: string;
  courseName: string;
  termNumber: number | null;
  semester: Semester | null;
  prerequisites: string[];
  dependents: string[];
  depth: number;          // Depth in the prereq tree (0 = no prereqs)
  status: 'completed' | 'scheduled' | 'missing' | 'conflict';
}

export interface PrerequisiteGraph {
  nodes: Map<string, PrerequisiteNode>;
  roots: string[];        // Courses with no prereqs
  leaves: string[];       // Courses with no dependents
  maxDepth: number;
}

// ---- Sequence State ----

export interface SequenceState {
  discipline: DisciplineSequence | null;
  disciplineName: string;
  startYear: number;
  placements: TermPlacement[];
  defaultPlacements: TermPlacement[];
  waivedConstraints: Set<string>;
  violations: ConstraintViolation[];
  isLoading: boolean;
  error: string | null;
}

// ---- Program Index (for scraping) ----

export interface ProgramIndexEntry {
  id: string;
  name: string;
  url: string;
  discipline: string;
  isCoop: boolean;
}

// ---- Cache Metadata ----

export interface CacheMetadata {
  version: string;
  lastUpdated: string;
  programCount: number;
  courseCount: number;
}

// ---- API Response Types ----

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  cached?: boolean;
}

// ---- Helper Functions ----

export function createTermId(term: Term, semester: Semester): string {
  if (term.type === 'gap') {
    return `gap-${semester.year}-${semester.season}`;
  }
  return `${term.type}-${term.number}-${semester.year}-${semester.season}`;
}

export function parseTermString(termStr: string): Term | null {
  const studyMatch = termStr.match(/Study\s+(\d+)/i);
  if (studyMatch) {
    return { type: 'study', number: parseInt(studyMatch[1]) };
  }
  
  const workMatch = termStr.match(/WORK\s+TERM\s+(\d+)/i);
  if (workMatch) {
    return { type: 'work', number: parseInt(workMatch[1]) };
  }
  
  return null;
}

export function formatTerm(term: Term): string {
  if (term.type === 'study') {
    return `Study ${term.number}`;
  }
  if (term.type === 'work') {
    return `Work Term ${term.number}`;
  }
  return 'Gap';
}

export function formatSemester(semester: Semester): string {
  const seasonLabel = semester.season.charAt(0).toUpperCase() + semester.season.slice(1);
  return `Year ${semester.year} ${seasonLabel}`;
}

export function compareSemesters(a: Semester, b: Semester): number {
  if (a.year !== b.year) return a.year - b.year;
  const seasonOrder: Record<Season, number> = { fall: 0, winter: 1, summer: 2 };
  return seasonOrder[a.season] - seasonOrder[b.season];
}

export function isSemesterBefore(a: Semester, b: Semester): boolean {
  return compareSemesters(a, b) < 0;
}

export function isSemesterAfter(a: Semester, b: Semester): boolean {
  return compareSemesters(a, b) > 0;
}

export function getNextSemester(semester: Semester): Semester {
  const seasonOrder: Season[] = ['fall', 'winter', 'summer'];
  const currentIndex = seasonOrder.indexOf(semester.season);
  
  if (currentIndex === 2) {
    // Summer -> Fall of next year
    return { year: semester.year + 1, season: 'fall' };
  }
  
  return { year: semester.year, season: seasonOrder[currentIndex + 1] };
}

export function getPreviousSemester(semester: Semester): Semester {
  const seasonOrder: Season[] = ['fall', 'winter', 'summer'];
  const currentIndex = seasonOrder.indexOf(semester.season);
  
  if (currentIndex === 0) {
    // Fall -> Summer of previous year
    return { year: semester.year - 1, season: 'summer' };
  }
  
  return { year: semester.year, season: seasonOrder[currentIndex - 1] };
}

export function semestersBetween(start: Semester, end: Semester): Semester[] {
  const semesters: Semester[] = [];
  let current = start;
  
  while (compareSemesters(current, end) <= 0) {
    semesters.push({ ...current });
    current = getNextSemester(current);
  }
  
  return semesters;
}

export function isGapTerm(term: Term): term is GapTerm {
  return term.type === 'gap';
}

export function isStudyTerm(term: Term): term is StudyTerm {
  return term.type === 'study';
}

export function isWorkTerm(term: Term): term is WorkTerm {
  return term.type === 'work';
}
