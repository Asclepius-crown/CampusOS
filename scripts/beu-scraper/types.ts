export interface BranchInfo {
  slug: string;
  name: string;
  url: string;
}

export interface TrackInfo {
  slug: string;
  name: string;
  url: string;
  semesters: SemesterLink[];
}

export interface SemesterLink {
  slug: string;
  name: string;
  url: string;
}

export interface CreditRow {
  title: string;
  code: string;
  l: string;
  t: string;
  p: string;
  credits: string;
}

export interface UnitModule {
  title: string;
  hours: string | null;
  topics: string[];
}

export interface ElectiveOption {
  title: string;
  code: string;
  modules: UnitModule[];
}

export interface Course {
  title: string;
  code: string;
  category: "theory" | "lab" | "elective";
  unitCount: number;
  units: UnitModule[];
  electiveOptions?: ElectiveOption[];
}

export interface SemesterSyllabus {
  branch: string;
  branchSlug: string;
  track: string;
  trackSlug: string;
  semester: string;
  semesterSlug: string;
  url: string;
  scrapedAt: string;
  creditsTable: CreditRow[];
  totalCredits: number | null;
  courses: Course[];
}

export interface SemesterStatusEntry {
  semester: string;
  semesterSlug: string;
  url: string;
  status: "ok" | "unavailable" | "error";
  courseCount: number;
  totalCredits: number | null;
  error?: string;
}

export interface TrackManifestEntry {
  track: string;
  trackSlug: string;
  semesters: SemesterStatusEntry[];
}

export interface BranchManifestEntry {
  branch: string;
  branchSlug: string;
  tracks: TrackManifestEntry[];
}

export interface IndexManifest {
  generatedAt: string;
  sourceUrl: string;
  branches: BranchManifestEntry[];
}

export interface ScraperOptions {
  branches: string[] | null;
  semesters: string[] | null;
  force: boolean;
  concurrency: number;
  outputDir: string;
}
