import * as cheerio from 'cheerio';
import { Course, Prerequisite, Corequisite, Season } from '@/lib/types';

const COURSE_BASE_URL = 'https://apps.ualberta.ca/catalogue/course';

/**
 * Known multi-part departments in the UofA catalog
 * Maps normalized department code to URL-format department code
 * e.g., "ENPH" → "en_ph" for URLs like /catalogue/course/en_ph/131
 */
const MULTI_PART_DEPARTMENTS: Record<string, string> = {
  'ENPH': 'en_ph',    // Engineering Physics
  'CIVE': 'civ_e',    // Civil Engineering
  'CHE': 'ch_e',      // Chemical Engineering
  'EE': 'e_e',        // Electrical Engineering (legacy)
  'MECE': 'mec_e',    // Mechanical Engineering
  'MINE': 'min_e',    // Mining Engineering
  'PETE': 'pet_e',    // Petroleum Engineering
  'MATE': 'mat_e',    // Materials Engineering
};

/**
 * Normalize a course ID to canonical format: DEPT-NUM
 * Examples:
 *   "EN PH 131" → "ENPH-131"
 *   "CIV E 330" → "CIVE-330"
 *   "E E 240" → "EE-240"
 *   "ECE 302" → "ECE-302"
 *   "ECE-302" → "ECE-302"
 * 
 * This is the format used for course IDs throughout the application.
 */
export function normalizeCourseId(courseId: string): string {
  // Replace all separators (hyphens, spaces, underscores) with spaces, then split
  const normalized = courseId.replace(/[-_\s]+/g, ' ').trim().toUpperCase();
  const parts = normalized.split(' ');
  
  // Find the first part that starts with a digit - that's the course number
  const numIndex = parts.findIndex(p => /^\d/.test(p));
  
  if (numIndex > 0) {
    // Join all department parts (no separator) and add hyphen before number
    const dept = parts.slice(0, numIndex).join('');
    const num = parts[numIndex];
    return `${dept}-${num}`;
  }
  
  // Fallback: Try to split by number boundary (handles "ECE302" without separator)
  const match = normalized.match(/^([A-Z]+)\s*(\d+.*)$/);
  if (match) {
    return `${match[1]}-${match[2]}`;
  }
  
  // Return as-is if we can't parse it
  return courseId.toUpperCase().replace(/\s+/g, '-');
}

/**
 * Convert a normalized department code to URL format
 * Uses known multi-part department mappings, otherwise returns lowercase
 */
function deptToUrlFormat(dept: string): string {
  const upper = dept.toUpperCase();
  if (MULTI_PART_DEPARTMENTS[upper]) {
    return MULTI_PART_DEPARTMENTS[upper];
  }
  return dept.toLowerCase();
}

/**
 * Parse course ID into department and number for URL construction
 * @param courseId - Course ID in any format
 * 
 * Returns dept with underscores for multi-part departments (for URL like civ_e, e_e)
 */
export function parseCourseId(courseId: string): { dept: string; num: string } {
  // Normalize separators to spaces
  const normalized = courseId.replace(/[-_\s]+/g, ' ').trim();
  const parts = normalized.split(' ');
  
  // Find the first part that starts with a digit - that's the course number
  // Everything before it is the department
  const numIndex = parts.findIndex(p => /^\d/.test(p));
  
  if (numIndex > 0) {
    // Check if we have a multi-part department from the original input
    if (numIndex > 1) {
      // Multiple letter parts before number - join with underscore for URL
      const dept = parts.slice(0, numIndex).join('_').toLowerCase();
      const num = parts[numIndex];
      return { dept, num };
    } else {
      // Single part - use lookup to check if it's a known multi-part dept
      const deptPart = parts[0].toUpperCase();
      const num = parts[numIndex];
      return { dept: deptToUrlFormat(deptPart), num };
    }
  }
  
  // Fallback: Try to split by number boundary (handles "ECE302" or "ENPH131")
  const match = normalized.match(/^([A-Za-z]+)\s*(\d+.*)$/);
  if (match) {
    const deptPart = match[1].toUpperCase();
    return { dept: deptToUrlFormat(deptPart), num: match[2] };
  }
  
  throw new Error(`Invalid course ID format: ${courseId}`);
}

/**
 * Build the catalog URL for a course
 */
export function buildCourseUrl(courseId: string): string {
  const { dept, num } = parseCourseId(courseId);
  return `${COURSE_BASE_URL}/${dept}/${num}`;
}

/**
 * Parse prerequisites from course description text
 * Handles complex patterns like:
 * - "Prerequisite: ECE 203"
 * - "Prerequisite: ECE 203 or E E 250"
 * - "Prerequisites: ECE 203, ECE 240"
 * - "Prerequisites: PHYS 130 or 144 or 146, and MATH 100 or 114 or 117 or 144"
 */
export function parsePrerequisites(description: string): Prerequisite[] {
  // Match prerequisite section
  const prereqMatch = description.match(/Prerequisite[s]?:\s*([^.]+)/i);
  if (!prereqMatch) return [];
  
  return parseRequirementGroups(prereqMatch[1]);
}

/**
 * Parse corequisites from course description text
 * Now supports OR logic like prerequisites
 */
export function parseCorequisites(description: string): Corequisite[] {
  // Match corequisite section
  const coreqMatch = description.match(/Corequisite[s]?:\s*([^.]+)/i);
  if (!coreqMatch) return [];
  
  return parseRequirementGroups(coreqMatch[1]);
}

/**
 * Parse requirement groups (works for both prereqs and coreqs)
 * Splits on ", and " or "; " to separate AND groups
 * Detects "or" within groups for one_of logic
 */
function parseRequirementGroups(text: string): Prerequisite[] {
  const groups: Prerequisite[] = [];
  
  // Split by ", and" or "; " as group separators (AND logic)
  // Also handle period-separated groups and standalone "and" between groups
  const groupTexts = text.split(/,\s+and\s+|;\s+|\.\s+(?=[A-Z])/i)
    .map(s => s.trim())
    .filter(s => s.length > 0);
  
  for (const groupText of groupTexts) {
    if (/\bor\b/i.test(groupText)) {
      // This is an OR group - need at least one
      const courses = extractCourseIdsWithInheritance(groupText);
      if (courses.length > 0) {
        groups.push({ type: 'one_of', courses });
      }
    } else {
      // All courses in this group are required (AND logic)
      const courses = extractCourseIdsWithInheritance(groupText);
      for (const course of courses) {
        groups.push({ type: 'required', courses: [course] });
      }
    }
  }
  
  return groups;
}

/**
 * Extract course IDs with department inheritance
 * Handles patterns like "PHYS 130 or 144" → ['PHYS-130', 'PHYS-144']
 * where "144" inherits the PHYS department from context
 * 
 * Multi-part departments like "CIV E 250" → "CIVE-250" (normalized format)
 */
function extractCourseIdsWithInheritance(text: string): string[] {
  const courses: string[] = [];
  let lastDept: string | null = null;
  
  // Keywords to ignore as department names
  const ignoredWords = new Set(['or', 'and', 'one', 'of', 'the', 'to', 'in', 'at', 'for', 'on', 'an', 'a']);
  
  // Match: optional DEPT (2-8 letters, possibly with spaces like "CIV E" or "E E"), then NUM (3-4 digits + optional letter)
  // The pattern captures optional department followed by course number
  // Note: CMPUT has 5 letters, departments can have spaces like "CIV E", "E E"
  const pattern = /(?:([A-Z]{2,8}(?:\s+[A-Z]{1,2})?)\s+)?(\d{3,4}[A-Z]?)\b/gi;
  
  let match;
  while ((match = pattern.exec(text)) !== null) {
    // Keep department as-is (with spaces) for now, we'll normalize at the end
    let dept = match[1] ? match[1].toUpperCase() : null;
    const num = match[2].toUpperCase();
    
    // Skip if the "department" is actually a common word like "or", "and"
    if (dept && ignoredWords.has(dept.toLowerCase().replace(/\s+/g, ''))) {
      dept = null;
    }
    
    // Use inherited department if none specified (or if it was a keyword)
    if (!dept && lastDept) {
      dept = lastDept;
    }
    
    if (dept) {
      // Use normalizeCourseId to get consistent format (e.g., "EN PH 131" → "ENPH-131")
      const courseId = normalizeCourseId(`${dept} ${num}`);
      courses.push(courseId);
      lastDept = dept;
    }
  }
  
  return courses;
}

/**
 * Parse term history from the dropdown to infer when course is offered
 */
export function parseTermHistory(html: string): { term: string; season: Season; year: number }[] {
  const $ = cheerio.load(html);
  const history: { term: string; season: Season; year: number }[] = [];
  
  // Find term dropdown items
  $('ul.dropdown-menu a.dropdown-item, .term-dropdown-menu a').each((_, el) => {
    const text = $(el).text().trim();
    
    // Parse patterns like "Fall Term 2025", "Winter Term 2020"
    const match = text.match(/(Fall|Winter|Summer)\s+Term\s+(\d{4})/i);
    if (match) {
      const season = match[1].toLowerCase() as Season;
      const year = parseInt(match[2]);
      history.push({ term: text, season, year });
    }
  });
  
  return history;
}

/**
 * Infer which terms a course is typically offered in
 * Based on the last 5 years of offering history
 */
export function inferTermAvailability(
  history: { season: Season; year: number }[],
  currentYear: number = new Date().getFullYear()
): Season[] {
  // Filter to last 5 years
  const recentHistory = history.filter(h => h.year >= currentYear - 5);
  
  if (recentHistory.length === 0) {
    // No recent history, assume all terms (permissive)
    return ['fall', 'winter', 'summer'];
  }
  
  // Get unique seasons
  const seasons = new Set(recentHistory.map(h => h.season));
  return Array.from(seasons);
}

/**
 * Scrape a course page and extract all relevant data
 */
export function parseCourseHtml(html: string, courseId: string): Course {
  const $ = cheerio.load(html);
  
  // Parse course title
  const titleEl = $('h1').first();
  const titleText = titleEl.text().trim();
  
  // Extract name from "ECE 302 - Electronic Devices"
  const nameParts = titleText.split(' - ');
  const name = nameParts.length > 1 ? nameParts.slice(1).join(' - ') : titleText;
  
  // Parse units from "3 units (fi 8)(EITHER, 3-1S-3/2)"
  const unitsEl = $('h5').first();
  const unitsText = unitsEl.text().trim();
  const unitsMatch = unitsText.match(/(\d+)\s*units?/i);
  const units = unitsMatch ? parseInt(unitsMatch[1]) : 3;
  
  // Get description (the paragraph after faculty link)
  const description = $('p').filter((_, el) => {
    const text = $(el).text();
    return text.length > 50 && !text.includes('Faculty of');
  }).first().text().trim();
  
  // Parse prerequisites
  const prerequisites = parsePrerequisites(description);
  
  // Parse corequisites (now with OR support)
  const corequisites = parseCorequisites(description);
  
  // Parse term history
  const termHistory = parseTermHistory(html);
  const offeredTerms = inferTermAvailability(termHistory);
  
  // Parse course ID parts (for URL construction)
  const { dept, num } = parseCourseId(courseId);
  
  return {
    id: normalizeCourseId(courseId),
    department: dept.toUpperCase().replace(/_/g, ''),  // Remove underscores for display
    number: num,
    name,
    units,
    description,
    prerequisites,
    corequisites,
    offeredTerms,
    lastUpdated: new Date().toISOString()
  };
}

/**
 * Fetch and parse a course from the UofA catalog
 */
export async function fetchCourse(courseId: string): Promise<Course> {
  const url = buildCourseUrl(courseId);
  
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'UofA Co-op Resequencer Tool (Educational)'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Failed to fetch course ${courseId}: ${response.status}`);
  }
  
  const html = await response.text();
  return parseCourseHtml(html, courseId);
}
