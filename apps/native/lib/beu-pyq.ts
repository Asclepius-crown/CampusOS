import datasetJson from "@/data/beu-pyq.json";
import { normalizeBeuCode, normalizeBeuTitle } from "@/utils/beu-normalize";

export type PyqExamType = "Regular" | "Backlog" | "Special" | "Old Course";

export type ParsedPaperHeader = {
  university: string | null;
  examTitle: string | null;
  subjectTitle: string | null;
  time: string | null;
  code: string | null;
  fullMarks: string | null;
};

export type ParsedQuestionItem = {
  text: string;
  options?: string[];
  marks?: string;
  freq?: number;
  hasImage?: boolean;
  hasTable?: boolean;
};

export type ParsedQuestionBlock = {
  title: string;
  marks: string | null;
  items: ParsedQuestionItem[];
};

export type ParsedPaper = {
  header: ParsedPaperHeader;
  instructions: string[];
  questions: ParsedQuestionBlock[];
  hasRichHtml: boolean;
};

export type NativePyqPaper = {
  id: string;
  examTitle: string;
  year: number | null;
  examType: PyqExamType;
  paperCode: string | null;
  fullMarks: string | null;
  time: string | null;
  structured: ParsedPaper;
  html: string;
};

export type NativePyqSubject = {
  id: string;
  code: string;
  paperCodes: string[];
  name: string;
  semesterGroup: string;
  syllabusCourseIds: string[];
  papers: NativePyqPaper[];
};

export type NativePyqDataset = {
  generatedAt: string;
  source: string;
  subjectCount: number;
  paperCount: number;
  subjects: NativePyqSubject[];
  courseToPyqIds: Record<string, string[]>;
};

const dataset = datasetJson as NativePyqDataset;

let subjectByIdCache: Map<string, NativePyqSubject> | null = null;
let paperByIdCache: Map<string, { subject: NativePyqSubject; paper: NativePyqPaper }> | null = null;

function ensurePyqIndexes() {
  if (subjectByIdCache && paperByIdCache) {
    return { subjectById: subjectByIdCache, paperById: paperByIdCache };
  }
  const subjectById = new Map<string, NativePyqSubject>();
  const paperById = new Map<string, { subject: NativePyqSubject; paper: NativePyqPaper }>();

  for (const subject of dataset.subjects) {
    subjectById.set(subject.id, subject);
    for (const paper of subject.papers) {
      paperById.set(paper.id, { subject, paper });
    }
  }

  subjectByIdCache = subjectById;
  paperByIdCache = paperById;
  return { subjectById, paperById };
}

export function getPyqStats(): { subjectCount: number; paperCount: number } {
  return {
    subjectCount: dataset.subjectCount,
    paperCount: dataset.paperCount,
  };
}

export function getPyqSubjects(): NativePyqSubject[] {
  return dataset.subjects;
}

export function getPyqSubjectById(id: string): NativePyqSubject | null {
  return ensurePyqIndexes().subjectById.get(id) ?? null;
}

export function getPyqPaperById(
  paperId: string,
): { subject: NativePyqSubject; paper: NativePyqPaper } | null {
  return ensurePyqIndexes().paperById.get(paperId) ?? null;
}

export function getPyqSemesterGroups(): string[] {
  const order = ["1st-2nd", "3rd-4th", "4th-5th", "5th-6th", "6th-7th", "7th-8th"];
  const present = new Set(dataset.subjects.map((s) => s.semesterGroup));
  return order.filter((g) => present.has(g));
}

export function findPyqSubjectsForCourse(params: {
  courseId?: string;
  code?: string;
  name?: string;
}): NativePyqSubject[] {
  const matched = new Map<string, NativePyqSubject>();

  if (params.courseId) {
    const { subjectById } = ensurePyqIndexes();
    const ids = dataset.courseToPyqIds[params.courseId] ?? [];
    for (const id of ids) {
      const sub = subjectById.get(id);
      if (sub) matched.set(sub.id, sub);
    }
  }

  if (matched.size === 0 && params.code) {
    const nc = normalizeBeuCode(params.code);
    if (nc) {
      for (const sub of dataset.subjects) {
        if (
          normalizeBeuCode(sub.code) === nc ||
          sub.paperCodes.some((pc) => normalizeBeuCode(pc) === nc)
        ) {
          matched.set(sub.id, sub);
        }
      }
    }
  }

  if (matched.size === 0 && params.name) {
    const nt = normalizeBeuTitle(params.name);
    if (nt) {
      for (const sub of dataset.subjects) {
        if (normalizeBeuTitle(sub.name) === nt) {
          matched.set(sub.id, sub);
        }
      }
    }
  }

  return [...matched.values()];
}

export function searchPyqSubjects(
  query: string,
  semesterGroup?: string | null,
): NativePyqSubject[] {
  const q = query.trim().toLowerCase();
  return dataset.subjects.filter((sub) => {
    if (semesterGroup && semesterGroup !== "All" && sub.semesterGroup !== semesterGroup) {
      return false;
    }
    if (!q) return true;
    return (
      sub.name.toLowerCase().includes(q) ||
      sub.code.toLowerCase().includes(q) ||
      sub.paperCodes.some((pc) => pc.toLowerCase().includes(q))
    );
  });
}
