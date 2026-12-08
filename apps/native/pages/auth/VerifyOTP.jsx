import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";

import AuthLayout from "@/components/auth/AuthLayout";
import AuthHeader from "@/components/auth/AuthHeader";
import AuthButton from "@/components/auth/AuthButton";
import { colors } from "@/constants/theme";

export default function VerifyOTP() {
  const [digits, setDigits] = useState(["", "", "", "", "", ""]);
  const [seconds, setSeconds] = useState(60);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const inputs = useRef([]);

  useEffect(() => {
    if (seconds <= 0) return undefined;
    const timer = setInterval(() => setSeconds((current) => Math.max(0, current - 1)), 1000);
    return () => clearInterval(timer);
  }, [seconds]);

  const updateDigit = (value, index) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((current) => current.map((item, itemIndex) => (itemIndex === index ? digit : item)));
    setError("");
    if (digit && index < 5) inputs.current[index + 1]?.focus();
  };

  const handleKeyPress = (event, index) => {
    if (event.nativeEvent.key === "Backspace" && !digits[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  const resend = () => {
    if (seconds > 0) return;
    setSeconds(60);
    setError("");
  };

  const verify = async () => {
    if (digits.some((digit) => !digit)) {
      setError("Enter the complete 6-digit code");
      return;
    }
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    setLoading(false);
    router.push("/reset-password");
  };

  return (
    <AuthLayout>
      <AuthHeader
        showBack
        title="Verify Your Account"
        description="Enter the 6-digit code sent to your registered email."
      />

      <View style={styles.form}>
        <Text style={styles.maskedEmail}>j•••@college.edu</Text>

        <View style={styles.otpRow}>
          {digits.map((digit, index) => (
            <TextInput
              key={index}
              ref={(ref) => (inputs.current[index] = ref)}
              value={digit}
              onChangeText={(value) => updateDigit(value, index)}
              onKeyPress={(event) => handleKeyPress(event, index)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
              style={[styles.otpBox, digit && styles.otpBoxFilled, error && styles.otpBoxError]}
              accessibilityLabel={`OTP digit ${index + 1}`}
            />
          ))}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          onPress={resend}
          disabled={seconds > 0}
          style={styles.resendRow}
        >
          <Text style={[styles.resendText, seconds === 0 && styles.resendActive]}>
            {seconds > 0 ? `Resend OTP in 0:${seconds.toString().padStart(2, "0")}` : "Resend OTP"}
          </Text>
        </Pressable>

        <AuthButton title="Verify" onPress={verify} loading={loading} />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    alignItems: "center",
    gap: 20,
    paddingTop: 34,
  },
  maskedEmail: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.muted,
  },
  otpRow: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  otpBox: {
    width: 48,
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.input,
    textAlign: "center",
    fontSize: 22,
    fontWeight: "700",
    color: colors.ink,
  },
  otpBoxFilled: {
    borderColor: colors.green,
  },
  otpBoxError: {
    borderColor: "#FCA5A5",
  },
  error: {
    alignSelf: "flex-start",
    fontSize: 12,
    color: "#D92D20",
  },
  resendRow: {
    alignSelf: "center",
    paddingVertical: 4,
  },
  resendText: {
    fontSize: 13,
    color: colors.muted,
  },
  resendActive: {
    color: colors.green,
    fontWeight: "700",
  },
});