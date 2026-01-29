import * as cheerio from 'cheerio';
import { Course, Prerequisite, Season } from '@/lib/types';

const COURSE_BASE_URL = 'https://apps.ualberta.ca/catalogue/course';

/**
 * Parse course ID into department and number
 * @param courseId - Course ID like "ECE-302" or "ECE 302"
 */
export function parseCourseId(courseId: string): { dept: string; num: string } {
  const normalized = courseId.replace(/[-\s]+/g, ' ').trim();
  const parts = normalized.split(' ');
  
  if (parts.length >= 2) {
    return {
      dept: parts[0].toLowerCase(),
      num: parts[1]
    };
  }
  
  // Try to split by number boundary
  const match = normalized.match(/^([A-Za-z]+)\s*(\d+.*)$/);
  if (match) {
    return {
      dept: match[1].toLowerCase(),
      num: match[2]
    };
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
 * Handles patterns like:
 * - "Prerequisite: ECE 203"
 * - "Prerequisite: ECE 203 or E E 250"
 * - "Prerequisites: ECE 203, ECE 240"
 */
export function parsePrerequisites(description: string): Prerequisite[] {
  const prerequisites: Prerequisite[] = [];
  
  // Match prerequisite section
  const prereqMatch = description.match(/Prerequisite[s]?:\s*([^.]+)/i);
  if (!prereqMatch) return prerequisites;
  
  const prereqText = prereqMatch[1];
  
  // Check for "or" pattern (one_of)
  if (/\bor\b/i.test(prereqText)) {
    const courses = extractCourseIds(prereqText);
    if (courses.length > 0) {
      prerequisites.push({
        type: 'one_of',
        courses
      });
    }
  } else {
    // All courses are required
    const courses = extractCourseIds(prereqText);
    for (const course of courses) {
      prerequisites.push({
        type: 'required',
        courses: [course]
      });
    }
  }
  
  return prerequisites;
}

/**
 * Extract course IDs from text
 * Handles formats: "ECE 203", "E E 250", "CMPUT 274"
 */
function extractCourseIds(text: string): string[] {
  const courses: string[] = [];
  
  // Pattern for course codes: 2-4 letters (with optional space), then 3-4 digits
  const pattern = /\b([A-Z]{2,4}(?:\s+[A-Z])?)\s*(\d{3,4}[A-Z]?)\b/gi;
  
  let match;
  while ((match = pattern.exec(text)) !== null) {
    // Normalize: remove internal spaces, uppercase
    const dept = match[1].replace(/\s+/g, '').toUpperCase();
    const num = match[2].toUpperCase();
    courses.push(`${dept}-${num}`);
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
  
  // Parse corequisites
  const corequisites: string[] = [];
  const coreqMatch = description.match(/Corequisite[s]?:\s*([^.]+)/i);
  if (coreqMatch) {
    corequisites.push(...extractCourseIds(coreqMatch[1]));
  }
  
  // Parse term history
  const termHistory = parseTermHistory(html);
  const offeredTerms = inferTermAvailability(termHistory);
  
  // Parse course ID parts
  const { dept, num } = parseCourseId(courseId);
  
  return {
    id: courseId.toUpperCase().replace(/\s+/g, '-'),
    department: dept.toUpperCase(),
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
