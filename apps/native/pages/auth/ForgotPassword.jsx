import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import AuthLayout from "@/components/auth/AuthLayout";
import AuthHeader from "@/components/auth/AuthHeader";
import AuthInput from "@/components/auth/AuthInput";
import AuthButton from "@/components/auth/AuthButton";
import { colors } from "@/constants/theme";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleContinue = async () => {
    if (!email.trim()) {
      setError("Email address is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address");
      return;
    }

    setError("");
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    setLoading(false);
    router.push("/verify-otp");
  };

  return (
    <AuthLayout>
      <AuthHeader
        showBack
        title="Forgot Password"
        description="Enter your registered email address to receive a password reset link and regain access to your account."
      />

      <View style={styles.form}>
        <AuthInput
          label="Email Address"
          placeholder="Email address"
          icon="mail"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setError("");
          }}
          error={error}
          keyboardType="email-address"
          autoComplete="email"
          onSubmitEditing={handleContinue}
        />

        <AuthButton title="Continue" onPress={handleContinue} loading={loading} />

        <Pressable style={styles.backRow} onPress={() => router.push("/login")} hitSlop={10}>
          <Text style={styles.backText}>Back to Login</Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 20,
    paddingTop: 38,
  },
  backRow: {
    alignSelf: "center",
    paddingVertical: 8,
  },
  backText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
  },
});