import { colors } from "@/constants/theme";

export type Course = {
  id: string;
  code: string;
  name: string;
  color: string;
};

export type ClassSession = {
  id: string;
  code: string;
  name: string;
  faculty: string;
  location: string;
  /** 24-hour "HH:mm" */
  start: string;
  /** 24-hour "HH:mm" */
  end: string;
};

export type DashboardNotification = {
  id: string;
  title: string;
  time: string;
};

export const student = {
  name: "Amit Raj",
  firstName: "Amit",
  initials: "AR",
  department: "Computer Science and Engineering",
  semester: "7th Semester",
};

export const courses: Course[] = [
  {
    id: "compiler-design",
    code: "CS-701",
    name: "Compiler Design",
    color: colors.pink,
  },
  {
    id: "machine-learning",
    code: "CS-703",
    name: "Machine Learning",
    color: colors.orange,
  },
  {
    id: "distributed-systems",
    code: "CS-705",
    name: "Distributed Systems",
    color: colors.purple,
  },
  {
    id: "software-engineering",
    code: "CS-707",
    name: "Software Engineering",
    color: colors.cyan,
  },
];

// Sample timetable for today. This array is the single source of truth for the
// header count and the "Today's Classes" list.
export const todaysClasses: ClassSession[] = [
  {
    id: "compiler-design-10",
    code: "CS-701",
    name: "Compiler Design",
    faculty: "Prof. R. K. Verma",
    location: "Room 304",
    start: "10:00",
    end: "11:00",
  },
  {
    id: "machine-learning-1130",
    code: "CS-703",
    name: "Machine Learning",
    faculty: "Dr. Anjali Singh",
    location: "AI Lab 2",
    start: "11:30",
    end: "12:30",
  },
];

export const notifications: DashboardNotification[] = [
  {
    id: "ml-assignment",
    title: "Machine Learning assignment is due tomorrow",
    time: "2h ago",
  },
  {
    id: "compiler-lab",
    title: "Compiler Design lab moved to Room 304",
    time: "5h ago",
  },
];
