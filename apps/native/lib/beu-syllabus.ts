import datasetJson from "@/data/beu-syllabus.json";
import { normalizeBeuCode, normalizeBeuTitle } from "@/utils/beu-normalize";

export type BeuUnit = {
  title: string;
  hours: string | null;
  topics: string[];
};

export type BeuElectiveOption = {
  title: string;
  code: string;
  units: BeuUnit[];
};

export type BeuCourseCategory = "theory" | "lab" | "elective";

export type BeuCourse = {
  code: string;
  title: string;
  category: BeuCourseCategory;
  units: BeuUnit[];
  electiveOptions?: BeuElectiveOption[];
};

export type BeuCourseRef = {
  id: string;
  credits: number | null;
};

export type BeuSemester = {
  name: string;
  slug: string;
  totalCredits: number | null;
  courses: BeuCourseRef[];
};

export type BeuTrack = {
  name: string;
  slug: string;
  semesters: BeuSemester[];
};

export type BeuBranch = {
  name: string;
  slug: string;
  tracks: BeuTrack[];
};

export type BeuDataset = {
  generatedAt: string;
  source: string;
  sourceGeneratedAt: string;
  branches: BeuBranch[];
  courses: Record<string, BeuCourse>;
};

export type BeuResolvedCourse = {
  id: string;
  credits: number | null;
  course: BeuCourse;
  branch: BeuBranch;
  track: BeuTrack;
  semester: BeuSemester;
  semesterNumber: number;
};

const dataset = datasetJson as unknown as BeuDataset;

export const beuBranches = dataset.branches;
export const beuCourses = dataset.courses;
export const beuGeneratedAt = dataset.generatedAt;
export const beuSource = dataset.source;

function parseSemesterNumber(slug: string) {
  const match = /^(\d+)/.exec(slug);
  return match ? Number.parseInt(match[1], 10) : 0;
}

export function semesterNumberFromSlug(slug: string) {
  return parseSemesterNumber(slug);
}

export function formatSemesterLabel(semester: number) {
  if (semester === 1) return "1st Semester";
  if (semester === 2) return "2nd Semester";
  if (semester === 3) return "3rd Semester";
  return `${semester}th Semester`;
}

export function semesterSlugFromNumber(semester: number) {
  if (semester === 1) return "1st-sem";
  if (semester === 2) return "2nd-sem";
  if (semester === 3) return "3rd-sem";
  return `${semester}th-sem`;
}

const ROLL_BRANCH_MAP: Record<string, { slug: string; label: string }> = {
  CS: { slug: "cse", label: "Computer Science & Engineering" },
  CSE: { slug: "cse", label: "Computer Science & Engineering" },
  CE: { slug: "civil", label: "Civil Engineering" },
  CIVIL: { slug: "civil", label: "Civil Engineering" },
  ME: { slug: "mechanical", label: "Mechanical Engineering" },
  MECH: { slug: "mechanical", label: "Mechanical Engineering" },
  MECHANICAL: { slug: "mechanical", label: "Mechanical Engineering" },
  EE: { slug: "electrical", label: "Electrical Engineering" },
  ELECTRICAL: { slug: "electrical", label: "Electrical Engineering" },
  EC: { slug: "ece", label: "Electronics & Comm. Engineering" },
  ECE: { slug: "ece", label: "Electronics & Comm. Engineering" },
  EEE: { slug: "eee", label: "Electrical & Electronics Engineering" },
  IT: { slug: "it", label: "Information Technology" },
  CH: { slug: "chemical", label: "Chemical Engineering" },
  CHE: { slug: "chemical", label: "Chemical Engineering" },
  CHEMICAL: { slug: "chemical", label: "Chemical Engineering" },
  MN: { slug: "mining", label: "Mining Engineering" },
  MI: { slug: "mining", label: "Mining Engineering" },
  MINING: { slug: "mining", label: "Mining Engineering" },
  AE: { slug: "aeronautical", label: "Aeronautical Engineering" },
  AERO: { slug: "aeronautical", label: "Aeronautical Engineering" },
  AERONAUTICAL: { slug: "aeronautical", label: "Aeronautical Engineering" },
  BM: { slug: "biomedical", label: "Biomedical Engineering" },
  BME: { slug: "biomedical", label: "Biomedical Engineering" },
  BIOMEDICAL: { slug: "biomedical", label: "Biomedical Engineering" },
  BT: { slug: "biotechnology", label: "Biotechnology" },
  BIOTECH: { slug: "biotechnology", label: "Biotechnology" },
  BIOTECHNOLOGY: { slug: "biotechnology", label: "Biotechnology" },
  FT: { slug: "fire", label: "Fire Tech. & Safety" },
  FIRE: { slug: "fire", label: "Fire Tech. & Safety" },
  FD: { slug: "food", label: "Food Technology" },
  FOOD: { slug: "food", label: "Food Technology" },
  RA: { slug: "robotics", label: "Robotics & Automation" },
  RO: { slug: "robotics", label: "Robotics & Automation" },
  ROBOTICS: { slug: "robotics", label: "Robotics & Automation" },
  PE: { slug: "production", label: "Production Engineering" },
  PROD: { slug: "production", label: "Production Engineering" },
  PRODUCTION: { slug: "production", label: "Production Engineering" },
  TE: { slug: "textile", label: "Textile Engineering" },
  TX: { slug: "textile", label: "Textile Engineering" },
  TEXTILE: { slug: "textile", label: "Textile Engineering" },
  VL: { slug: "vlsi", label: "VLSI Design & Technology" },
  VLSI: { slug: "vlsi", label: "VLSI Design & Technology" },
};

/**
 * Infers the current B.Tech semester (1-8) from the student's admission year.
 *
 * Academic sessions start in July: July-December correspond to odd semesters
 * (1, 3, 5, 7) and January-June correspond to even semesters (2, 4, 6, 8).
 * For example, a `23CS10` student (2023 admission, 2027 passout) defaults to
 * 7th semester in late 2026.
 */
export function inferSemesterFromAdmissionYear(admissionYear: number, now = new Date()) {
  const month = now.getMonth();
  const year = now.getFullYear();
  const isOddSemester = month >= 6;
  const academicYearStart = isOddSemester ? year : year - 1;
  const yearsElapsed = academicYearStart - admissionYear;
  return Math.min(8, Math.max(1, yearsElapsed * 2 + (isOddSemester ? 1 : 2)));
}

export type ResolvedStudentAcademics = {
  rollNo: string | null;
  branchCode: string | null;
  branchSlug: string | null;
  branchName: string | null;
  admissionYear: number | null;
  passoutYear: number | null;
  defaultSemester: number | null;
  defaultSemesterSlug: string | null;
};

export function resolveStudentAcademics(
  rollNo?: string | null,
  branch?: string | null,
  now = new Date(),
): ResolvedStudentAcademics {
  const normalizedRollNo = rollNo?.trim().toUpperCase() || null;
  const match = normalizedRollNo ? /^(\d{2})([A-Z]+)(\d+)$/.exec(normalizedRollNo) : null;

  const admissionYear = match ? 2000 + Number.parseInt(match[1], 10) : null;
  const passoutYear = admissionYear !== null ? admissionYear + 4 : null;
  const branchCode = (match?.[2] ?? branch?.trim().toUpperCase()) || null;

  const mappedBranch = branchCode ? ROLL_BRANCH_MAP[branchCode] : undefined;
  const matchedBeuBranch = mappedBranch
    ? getBeuBranch(mappedBranch.slug)
    : branchCode
      ? getBeuBranch(branchCode.toLowerCase())
      : null;

  const branchSlug = matchedBeuBranch?.slug ?? mappedBranch?.slug ?? null;
  const branchName = matchedBeuBranch?.name ?? mappedBranch?.label ?? branchCode;

  const defaultSemester =
    admissionYear !== null ? inferSemesterFromAdmissionYear(admissionYear, now) : null;

  return {
    rollNo: normalizedRollNo,
    branchCode,
    branchSlug,
    branchName,
    admissionYear,
    passoutYear,
    defaultSemester,
    defaultSemesterSlug: defaultSemester !== null ? semesterSlugFromNumber(defaultSemester) : null,
  };
}

const resolvedCourses: BeuResolvedCourse[] = [];
const semesterCourses = new Map<BeuSemester, BeuResolvedCourse[]>();

for (const branch of dataset.branches) {
  for (const track of branch.tracks) {
    for (const semester of track.semesters) {
      const semesterNumber = parseSemesterNumber(semester.slug);
      const entries: BeuResolvedCourse[] = [];

      for (const ref of semester.courses) {
        const course = dataset.courses[ref.id];
        if (!course) continue;

        const entry: BeuResolvedCourse = {
          id: ref.id,
          credits: ref.credits,
          course,
          branch,
          track,
          semester,
          semesterNumber,
        };

        entries.push(entry);
        resolvedCourses.push(entry);
      }

      semesterCourses.set(semester, entries);
    }
  }
}

export const allBeuCourses = resolvedCourses;

export function getBeuCourse(id: string | undefined): BeuCourse | null {
  if (!id) return null;
  return dataset.courses[id] ?? null;
}

export function getBeuBranch(slug: string | undefined): BeuBranch | null {
  if (!slug) return null;
  return dataset.branches.find((branch) => branch.slug === slug) ?? null;
}

export function getBeuTrack(branch: BeuBranch, slug: string | undefined): BeuTrack | null {
  if (!slug) return null;
  return branch.tracks.find((track) => track.slug === slug) ?? null;
}

export function getBeuSemester(track: BeuTrack, slug: string | undefined): BeuSemester | null {
  if (!slug) return null;
  return track.semesters.find((semester) => semester.slug === slug) ?? null;
}

export function resolveBeuCourses(semester: BeuSemester): BeuResolvedCourse[] {
  return semesterCourses.get(semester) ?? [];
}

export function normalizeCourseCode(value: string) {
  return value
    .toUpperCase()
    .replace(/[‐‑‒–—―]/g, "-")
    .replace(/\s+/g, "");
}

function compactCourseCode(value: string) {
  return normalizeBeuCode(value).toUpperCase();
}

export function normalizeCourseTitle(value: string) {
  return normalizeBeuTitle(value);
}

export type BeuCourseSearch = {
  courseId?: string;
  name?: string;
  code?: string;
  semester?: number;
  branchSlug?: string;
  trackSlug?: string;
};

function scoreCourse(entry: BeuResolvedCourse, search: BeuCourseSearch) {
  let score = 0;
  let matched = false;

  if (search.courseId) {
    if (entry.id === search.courseId) {
      score += 200;
      matched = true;
    }
  }

  if (search.code) {
    const requested = normalizeCourseCode(search.code);
    const compactRequested = compactCourseCode(search.code);
    const courseCode = normalizeCourseCode(entry.course.code);

    if (courseCode === requested) {
      score += 100;
      matched = true;
    } else if (compactRequested && compactCourseCode(entry.course.code) === compactRequested) {
      score += 80;
      matched = true;
    } else if (
      compactRequested &&
      compactCourseCode(entry.course.code).includes(compactRequested)
    ) {
      score += 30;
      matched = true;
    }
  }

  if (search.name) {
    const requested = normalizeCourseTitle(search.name);
    const courseTitle = normalizeCourseTitle(entry.course.title);

    if (requested && courseTitle === requested) {
      score += 60;
      matched = true;
    } else if (requested && courseTitle.startsWith(requested)) {
      score += 40;
      matched = true;
    } else if (requested && courseTitle.includes(requested)) {
      score += 20;
      matched = true;
    } else if (requested && requested.includes(courseTitle)) {
      score += 10;
      matched = true;
    }
  }

  if (!matched) return null;

  if (search.semester && entry.semesterNumber === search.semester) score += 35;
  if (search.branchSlug && entry.branch.slug === search.branchSlug) score += 15;
  if (search.trackSlug && entry.track.slug === search.trackSlug) score += 10;

  return score;
}

/**
 * Finds syllabus entries matching a subject code and/or name.
 *
 * User-created classroom subjects use codes like `CS-701`, which do not exist in
 * the BEU catalogue, so the title is used as a fallback and the caller can pick
 * the best-scoring entry from the returned list.
 */
export function findBeuCourses(search: BeuCourseSearch): BeuResolvedCourse[] {
  if (!search.courseId && !search.name?.trim() && !search.code?.trim()) {
    return [];
  }

  const scored: { entry: BeuResolvedCourse; score: number }[] = [];

  for (const entry of resolvedCourses) {
    const score = scoreCourse(entry, search);
    if (score !== null) {
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((item) => item.entry);
}

export function findBeuCourse(search: BeuCourseSearch): BeuResolvedCourse | null {
  return findBeuCourses(search)[0] ?? null;
}

export function searchBeuCourses(query: string, limit = 40): BeuResolvedCourse[] {
  const normalized = normalizeCourseTitle(query);
  if (!normalized) return [];

  return resolvedCourses
    .filter((entry) => {
      const title = normalizeCourseTitle(entry.course.title);
      return (
        title.includes(normalized) ||
        normalizeCourseCode(entry.course.code).includes(normalizeCourseCode(query))
      );
    })
    .slice(0, limit);
}

export function formatBeuCourseContext(entry: BeuResolvedCourse) {
  return `${entry.branch.name} · ${entry.track.name} · ${entry.semester.name}`;
}
