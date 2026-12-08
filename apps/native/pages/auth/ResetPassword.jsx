import React, { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import AuthLayout from "@/components/auth/AuthLayout";
import AuthHeader from "@/components/auth/AuthHeader";
import PasswordInput from "@/components/auth/PasswordInput";
import AuthButton from "@/components/auth/AuthButton";
import { colors } from "@/constants/theme";

export default function ResetPassword() {
  const confirmRef = useRef(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const resetPassword = async () => {
    const next = {};
    if (password.length < 8) next.password = "Use at least 8 characters";
    else if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      next.password = "Include one uppercase letter and one number";
    }
    if (!confirm) next.confirm = "Confirm your new password";
    else if (confirm !== password) next.confirm = "Passwords do not match";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    setLoading(false);
    setSuccess(true);
  };

  if (success) {
    return (
      <AuthLayout>
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark-circle-outline" size={66} color={colors.green} />
          </View>
          <Text style={styles.successTitle}>Password Reset Successful</Text>
          <Text style={styles.successDescription}>Your password has been updated successfully.</Text>
          <AuthButton title="Continue to Login" onPress={() => router.replace("/login")} />
        </View>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthHeader
        showBack
        title="Reset Password"
        description="Create a new password for your CampusOS account."
      />

      <View style={styles.form}>
        <PasswordInput
          label="New Password"
          placeholder="Enter new password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: undefined }));
          }}
          error={errors.password}
          autoComplete="new-password"
          onSubmitEditing={() => confirmRef.current?.focus()}
        />
        <PasswordInput
          inputRef={confirmRef}
          label="Confirm New Password"
          placeholder="Confirm new password"
          value={confirm}
          onChangeText={(value) => {
            setConfirm(value);
            setErrors((current) => ({ ...current, confirm: undefined }));
          }}
          error={errors.confirm}
          autoComplete="new-password"
          onSubmitEditing={resetPassword}
        />

        <View style={styles.requirements}>
          <Text style={styles.requirementTitle}>Password requirements</Text>
          <Text style={styles.requirement}>• At least 8 characters</Text>
          <Text style={styles.requirement}>• One uppercase letter and one number</Text>
        </View>

        <AuthButton title="Reset Password" onPress={resetPassword} loading={loading} />

        <Pressable onPress={() => router.push("/login")} style={styles.backRow}>
          <Text style={styles.backText}>Back to Login</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 18,
    paddingTop: 32,
  },
  requirements: {
    borderRadius: 12,
    backgroundColor: colors.soft,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  requirementTitle: {
    marginBottom: 4,
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  requirement: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.muted,
  },
  backRow: {
    alignSelf: "center",
    paddingVertical: 6,
  },
  backText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
  },
  success: {
    minHeight: 620,
    justifyContent: "center",
    alignItems: "center",
    gap: 14,
  },
  successIcon: {
    marginBottom: 8,
  },
  successTitle: {
    maxWidth: 360,
    textAlign: "center",
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
    color: colors.ink,
  },
  successDescription: {
    marginBottom: 12,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
  },
});
