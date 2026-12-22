import { authClient } from "@/lib/auth-client";
import { queryClient, trpc } from "@/utils/trpc";

export type FacultyAuthResult =
  | { ok: true }
  | { ok: false; message: string };

export type FacultyRegistrationResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export async function registerFaculty(
  name: string,
  facultyId: string,
  email: string,
  password: string,
): Promise<FacultyRegistrationResult> {
  let signUpError: { message?: string } | undefined;

  await authClient.signUp.email(
    {
      name: name.trim(),
      email: email.trim(),
      password,
      role: "faculty",
      facultyId: facultyId.trim().toUpperCase(),
    },
    {
      onError(error) {
        signUpError = { message: error.error?.message };
      },
    },
  );

  if (signUpError) {
    return {
      ok: false,
      message:
        signUpError.message ||
        "Unable to create the faculty account. Please try again.",
    };
  }

  await authClient.signOut();
  return {
    ok: true,
    message:
      "Registration submitted. You can now login to the Faculty Portal.",
  };
}

type FacultySessionUser = {
  role?: string;
};

export async function loginFaculty(
  identifier: string,
  password: string,
  rememberMe: boolean,
) {
  const credential = identifier.trim();
  let signInError: { message?: string } | undefined;

  let resolvedEmail: string | null = null;
  try {
    const resolved = await queryClient.fetchQuery(
      trpc.faculty.resolveLoginIdentifier.queryOptions({ identifier: credential }),
    );
    resolvedEmail = resolved.email;
  } catch {
    return {
      ok: false,
      message: "Unable to verify faculty credentials. Please try again.",
    } satisfies FacultyAuthResult;
  }

  if (!resolvedEmail) {
    return {
      ok: false,
      message: "No faculty account matches these credentials.",
    } satisfies FacultyAuthResult;
  }

  await authClient.signIn.email(
    { email: resolvedEmail, password, rememberMe },
    {
      onError(error) {
        signInError = { message: error.error?.message };
      },
    },
  );

  if (signInError) {
    return {
      ok: false,
      message: signInError.message || "Invalid faculty credentials.",
    } satisfies FacultyAuthResult;
  }

  const { data: session } = await authClient.getSession();
  const user = session?.user as (typeof session extends null ? never : FacultySessionUser) | undefined;

  if (
    !user ||
    user.role !== "faculty"
  ) {
    await authClient.signOut();
    return {
      ok: false,
      message: "This account is not authorized for Faculty Portal access.",
    } satisfies FacultyAuthResult;
  }

  return { ok: true } satisfies FacultyAuthResult;
}
