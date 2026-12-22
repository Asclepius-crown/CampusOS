import { createContext, useContext, type ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

type FacultyContextValue = {
  isFacultySession: boolean;
  facultyName: string | null;
  facultyId: string | null;
};

const FacultyContext = createContext<FacultyContextValue>({
  isFacultySession: false,
  facultyName: null,
  facultyId: null,
});

export function FacultyProvider({ children }: { children: ReactNode }) {
  const { data: session } = authClient.useSession();
  const user = session?.user as typeof session extends null
    ? never
    : {
        role?: string;
        facultyId?: string;
      } | undefined;
  const isFacultySession = user?.role === "faculty";

  return (
    <FacultyContext.Provider
      value={{
        isFacultySession,
        facultyName: isFacultySession ? (session?.user.name ?? null) : null,
        facultyId: isFacultySession ? (user.facultyId ?? null) : null,
      }}
    >
      {children}
    </FacultyContext.Provider>
  );
}

export function useFaculty() {
  return useContext(FacultyContext);
}
