import { router } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, type TextInput, View } from "react-native";

import { AuthButton } from "@/components/auth/auth-button";
import { AuthHeader } from "@/components/auth/auth-header";
import { AuthInput } from "@/components/auth/auth-input";
import { AuthLayout } from "@/components/auth/auth-layout";
import { PasswordInput } from "@/components/auth/password-input";
import { colors } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import { isValidEmail, isValidRollNo, normalizeRollNo } from "@/utils/auth-validation";
import { queryClient } from "@/utils/trpc";

type RegisterValues = {
  fullName: string;
  rollNo: string;
  email: string;
  password: string;
  confirm: string;
};

type RegisterErrors = Partial<Record<keyof RegisterValues | "form", string>>;

export default function RegisterScreen() {
  const rollNoRef = useRef<TextInput | null>(null);
  const emailRef = useRef<TextInput | null>(null);
  const passwordRef = useRef<TextInput | null>(null);
  const confirmRef = useRef<TextInput | null>(null);
  const [values, setValues] = useState<RegisterValues>({
    fullName: "",
    rollNo: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [loading, setLoading] = useState(false);

  const setValue = (key: keyof RegisterValues, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const validate = () => {
    const next: RegisterErrors = {};
    if (values.fullName.trim().length < 2) next.fullName = "Enter your full name";
    if (!isValidRollNo(values.rollNo)) {
      next.rollNo = "Enter a roll number like 23CS10";
    }
    if (!values.email.trim()) next.email = "College email is required";
    else if (!isValidEmail(values.email)) next.email = "Enter a valid email address";
    if (values.password.length < 8) next.password = "Use at least 8 characters";
    if (!values.confirm) next.confirm = "Confirm your password";
    else if (values.confirm !== values.password) next.confirm = "Passwords do not match";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    if (loading) return;
    if (!validate()) return;
    setLoading(true);
    setErrors({});

    try {
      await authClient.signUp.email(
        {
          name: values.fullName.trim(),
          email: values.email.trim(),
          password: values.password,
          rollNo: normalizeRollNo(values.rollNo),
        },
        {
          onError(error) {
            setErrors({
              form: error.error?.message || "Unable to create account. Please try again.",
            });
          },
          onSuccess() {
            queryClient.clear();
          },
        },
      );
    } catch {
      setErrors({ form: "Unable to connect. Check your connection and try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <AuthHeader
        showBack
        title="Create Account"
        description="Create a new account to get started and access your campus services."
      />

      <View style={styles.form}>
        <AuthInput
          label="Full Name"
          placeholder="Full name"
          icon="user"
          value={values.fullName}
          onChangeText={(value) => setValue("fullName", value)}
          error={errors.fullName}
          autoComplete="name"
          autoCapitalize="words"
          onSubmitEditing={() => rollNoRef.current?.focus()}
        />
        <AuthInput
          inputRef={rollNoRef}
          label="Roll No."
          placeholder="23CS10"
          icon="hash"
          value={values.rollNo}
          onChangeText={(value) => setValue("rollNo", value.toUpperCase())}
          error={errors.rollNo}
          autoCapitalize="characters"
          onSubmitEditing={() => emailRef.current?.focus()}
        />
        <AuthInput
          inputRef={emailRef}
          label="College Email Address"
          placeholder="john@college.edu"
          icon="mail"
          value={values.email}
          onChangeText={(value) => setValue("email", value)}
          error={errors.email}
          keyboardType="email-address"
          autoComplete="email"
          autoCapitalize="none"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <PasswordInput
          inputRef={passwordRef}
          label="Password"
          placeholder="Password"
          value={values.password}
          onChangeText={(value) => setValue("password", value)}
          error={errors.password}
          autoComplete="new-password"
          returnKeyType="next"
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
        <PasswordInput
          inputRef={confirmRef}
          label="Confirm Password"
          placeholder="Confirm password"
          value={values.confirm}
          onChangeText={(value) => setValue("confirm", value)}
          error={errors.confirm}
          autoComplete="new-password"
          onSubmitEditing={() => void handleRegister()}
        />

        {errors.form ? (
          <View style={styles.formError}>
            <Text style={styles.formErrorText}>{errors.form}</Text>
          </View>
        ) : null}

        <AuthButton
          title="Create Account"
          onPress={() => void handleRegister()}
          loading={loading}
        />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Pressable onPress={() => router.push("/login")} hitSlop={8}>
            <Text style={styles.footerLink}>Sign In here</Text>
          </Pressable>
        </View>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 16,
    paddingTop: 28,
  },
  formError: {
    borderRadius: 12,
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  formErrorText: {
    fontSize: 13,
    lineHeight: 18,
    color: "#B42318",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 4,
  },
  footerText: {
    fontSize: 13,
    color: colors.muted,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
});
