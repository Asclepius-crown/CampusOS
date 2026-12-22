import { Redirect } from "expo-router";

import { FacultyProvider } from "@/faculty/context/faculty-context";
import { FacultyNavigator } from "@/faculty/navigation/faculty-navigator";
import { authClient } from "@/lib/auth-client";

export default function FacultyLayout() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as typeof session extends null
    ? never
    : {
        role?: string;
      } | undefined;
  const isAuthorized = user?.role === "faculty";

  if (isPending) return null;
  if (!isAuthorized) return <Redirect href={"/faculty-login" as never} />;

  return (
    <FacultyProvider>
      <FacultyNavigator />
    </FacultyProvider>
  );
}
