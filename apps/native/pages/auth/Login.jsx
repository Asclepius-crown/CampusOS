import React, { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import AuthLayout from "@/components/auth/AuthLayout";
import AuthHeader from "@/components/auth/AuthHeader";
import AuthInput from "@/components/auth/AuthInput";
import PasswordInput from "@/components/auth/PasswordInput";
import AuthButton from "@/components/auth/AuthButton";
import { colors } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/utils/trpc";

export default function Login() {
  const passwordRef = useRef(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = "Email address is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid email address";
    if (!password) next.password = "Password is required";
    else if (password.length < 8) next.password = "Use at least 8 characters";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    if (loading) return;
    if (!validate()) return;
    setLoading(true);
    setErrors({});

    try {
      await authClient.signIn.email(
        { email: email.trim(), password, rememberMe: remember },
        {
          onError(error) {
            setErrors({ form: error.error?.message || "Unable to sign in. Check your details and try again." });
          },
          onSuccess() {
            queryClient.clear();
            router.replace("/(tabs)");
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
        title="Log in"
        description="Enter your email and password to securely access your campus account."
      />

      <View style={styles.form}>
        <AuthInput
          label="Email Address"
          placeholder="Email address"
          icon="mail"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((current) => ({ ...current, email: undefined, form: undefined }));
          }}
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
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: undefined, form: undefined }));
          }}
          error={errors.password}
          autoComplete="password"
          onSubmitEditing={handleLogin}
        />

        {errors.form ? (
          <View style={styles.formError}>
            <Text style={styles.formErrorText}>{errors.form}</Text>
          </View>
        ) : null}

        <View style={styles.optionsRow}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            onPress={() => setRemember((current) => !current)}
            style={styles.rememberRow}
          >
            <View style={[styles.checkbox, remember && styles.checkboxChecked]}>
              {remember ? <Ionicons name="checkmark" size={13} color={colors.white} /> : null}
            </View>
            <Text style={styles.rememberText}>Remember me</Text>
          </Pressable>

          <Pressable onPress={() => router.push("/forgot-password")} hitSlop={8}>
            <Text style={styles.linkText}>Forgot Password?</Text>
          </Pressable>
        </View>

        <AuthButton title="Login" onPress={handleLogin} loading={loading} />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Pressable onPress={() => router.push("/register")} hitSlop={8}>
            <Text style={styles.footerLink}>Sign Up here</Text>
          </Pressable>
        </View>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 18,
    paddingTop: 38,
  },
  optionsRow: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.input,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    borderColor: colors.green,
    backgroundColor: colors.green,
  },
  rememberText: {
    fontSize: 13,
    color: colors.muted,
  },
  linkText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.green,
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
    paddingTop: 8,
  },
  footerText: {
    fontSize: 13,
    color: colors.muted,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.green,
  },
});