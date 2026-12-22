import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "@/constants/theme";
import { authClient } from "@/lib/auth-client";
import { loginFaculty } from "@/faculty/services/faculty-auth-service";

type FacultyLoginErrors = {
  identifier?: string;
  password?: string;
  form?: string;
};

export default function FacultyLoginScreen() {
  const insets = useSafeAreaInsets();
  const passwordRef = useRef<TextInput | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FacultyLoginErrors>({});
  const { data: session } = authClient.useSession();

  useEffect(() => {
    const user = session?.user as typeof session extends null
      ? never
      : {
          role?: string;
        } | undefined;
    if (user?.role === "faculty") {
      router.replace("/(faculty)/dashboard" as never);
    }
  }, [session]);

  const validate = () => {
    const next: FacultyLoginErrors = {};
    const value = identifier.trim();
    if (!value) {
      next.identifier = "Faculty ID or college email is required";
    } else if (value.includes("@") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      next.identifier = "Enter a valid college email address";
    }
    if (!password) {
      next.password = "Password is required";
    } else if (password.length < 8) {
      next.password = "Use at least 8 characters";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    if (loading || !validate()) return;
    setLoading(true);
    setErrors({});

    try {
      const result = await loginFaculty(identifier, password, remember);
      if (!result.ok) {
        setErrors({ form: result.message });
        return;
      }
      router.replace("/(faculty)/dashboard" as never);
    } catch {
      setErrors({
        form: "Unable to connect. Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const dots = Array.from({ length: 36 });

  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={styles.dots}>
        {dots.map((_, index) => (
          <View
            key={index}
            style={[
              styles.dot,
              {
                left: `${(index * 17) % 100}%`,
                top: `${(index * 29) % 100}%`,
              } as never,
            ]}
          />
        ))}
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={insets.top}
      >
        <ScrollView
          bounces={false}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            {
              paddingTop: Math.max(insets.top, 18),
              paddingBottom: Math.max(insets.bottom, 24),
              paddingHorizontal: Math.max(insets.left, insets.right, 12),
            },
          ]}
        >
          <View style={styles.shell}>
            <View style={styles.branding}>
              <View style={styles.brandRow}>
                <View style={styles.logoMark}>
                  <Ionicons name="school" size={25} color={colors.onPrimary} />
                </View>
                <View style={styles.brandNameRow}>
                  <Text style={styles.brandName}>CampusOS</Text>
                  <View style={styles.facultyBadge}>
                    <Text style={styles.facultyBadgeText}>FACULTY</Text>
                  </View>
                </View>
              </View>
              <Text style={styles.institution}>Government Engineering College, Buxar</Text>
            </View>

            <View style={styles.loginCard}>
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.description}>
                Sign in with your faculty credentials.
              </Text>

              <View style={styles.form}>
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Faculty ID or College Email</Text>
                  <View style={[styles.field, errors.identifier ? styles.fieldError : null]}>
                    <Ionicons
                      name="person-outline"
                      size={19}
                      color={errors.identifier ? "#D92D20" : colors.inkMuted}
                    />
                    <TextInput
                      value={identifier}
                      onChangeText={(value) => {
                        setIdentifier(value);
                        setErrors((current) => ({
                          ...current,
                          identifier: undefined,
                          form: undefined,
                        }));
                      }}
                      placeholder="GECB-CSE-042"
                      placeholderTextColor="#A4A7AE"
                      autoComplete="username"
                      autoCapitalize="none"
                      returnKeyType="next"
                      onSubmitEditing={() => passwordRef.current?.focus()}
                      style={styles.input}
                    />
                  </View>
                  {errors.identifier ? (
                    <Text style={styles.fieldErrorText}>{errors.identifier}</Text>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Password</Text>
                  <View style={[styles.field, errors.password ? styles.fieldError : null]}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={19}
                      color={errors.password ? "#D92D20" : colors.inkMuted}
                    />
                    <TextInput
                      ref={passwordRef}
                      value={password}
                      onChangeText={(value) => {
                        setPassword(value);
                        setErrors((current) => ({
                          ...current,
                          password: undefined,
                          form: undefined,
                        }));
                      }}
                      placeholder="Enter your password"
                      placeholderTextColor="#A4A7AE"
                      secureTextEntry={!passwordVisible}
                      autoComplete="password"
                      autoCapitalize="none"
                      returnKeyType="done"
                      onSubmitEditing={() => void handleLogin()}
                      style={styles.input}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
                      hitSlop={8}
                      onPress={() => setPasswordVisible((current) => !current)}
                      style={styles.passwordToggle}
                    >
                      <Ionicons
                        name={passwordVisible ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color={colors.inkMuted}
                      />
                    </Pressable>
                  </View>
                  {errors.password ? (
                    <Text style={styles.fieldErrorText}>{errors.password}</Text>
                  ) : null}
                </View>

                {errors.form ? (
                  <View style={styles.formError}>
                    <Text selectable style={styles.formErrorText}>{errors.form}</Text>
                  </View>
                ) : null}

                <View style={styles.optionsRow}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: remember }}
                    onPress={() => setRemember((current) => !current)}
                    style={styles.rememberRow}
                  >
                    <View style={[styles.checkbox, remember ? styles.checkboxChecked : null]}>
                      {remember ? (
                        <Ionicons name="checkmark" size={13} color={colors.onPrimary} />
                      ) : null}
                    </View>
                    <Text style={styles.rememberText}>Remember Me</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => router.push("/faculty-forgot-password" as never)}
                  >
                    <Text style={styles.forgotText}>Forgot Password?</Text>
                  </Pressable>
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push("/faculty-register" as never)}
                  style={styles.registerLink}
                >
                  <Text style={styles.registerLinkText}>
                    New faculty? <Text style={styles.registerLinkStrong}>Create an account</Text>
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace("/login" as never)}
                  style={styles.registerLink}
                >
                  <Text style={styles.registerLinkText}>Back to Student Login</Text>
                </Pressable>

                <View style={styles.gradientButtonBorder}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: loading, busy: loading }}
                    disabled={loading}
                    onPress={() => void handleLogin()}
                    style={({ pressed }) => [
                      styles.loginButton,
                      pressed && !loading ? styles.loginButtonPressed : null,
                    ]}
                  >
                    {loading ? (
                      <ActivityIndicator color={colors.onPrimary} />
                    ) : (
                      <View style={styles.loginButtonContent}>
                        <Text style={styles.loginButtonText}>Login to Faculty Portal</Text>
                        <View style={styles.arrowBadge}>
                          <Ionicons name="arrow-forward" size={18} color={colors.primary} />
                        </View>
                      </View>
                    )}
                  </Pressable>
                </View>

                <View style={styles.authorizationCard}>
                  <View style={styles.shieldBox}>
                    <Ionicons name="shield-checkmark-outline" size={18} color={colors.ink} />
                  </View>
                  <Text style={styles.authorizationText}>
                    Authorized access only. Faculty accounts are restricted to verified GEC Buxar faculty users.
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <Text style={styles.footer}>CampusOS v2.4 · Academic ERP · GEC Buxar</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#202124",
  },
  dots: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.42,
  },
  dot: {
    position: "absolute",
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "#6E7075",
  },
  keyboardView: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
  },
  shell: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    borderRadius: 36,
    backgroundColor: "#F1F1F0",
    paddingHorizontal: 18,
    paddingTop: 28,
    paddingBottom: 20,
  },
  branding: {
    alignItems: "center",
    paddingBottom: 24,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  logoMark: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  brandNameRow: {
    marginLeft: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  brandName: {
    fontFamily: fonts.serif,
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  facultyBadge: {
    marginLeft: 8,
    borderRadius: 999,
    backgroundColor: "#F7E5C6",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  facultyBadgeText: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: colors.ink,
  },
  institution: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 18,
    color: colors.inkMuted,
  },
  loginCard: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
    color: colors.ink,
  },
  description: {
    marginTop: 7,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkMuted,
  },
  form: {
    gap: 16,
    marginTop: 22,
  },
  fieldGroup: {
    gap: 7,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
    color: colors.ink,
  },
  field: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
  },
  fieldError: {
    borderColor: "#FCA5A5",
  },
  fieldErrorText: {
    fontSize: 12,
    lineHeight: 16,
    color: "#D92D20",
  },
  input: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 15,
    color: colors.ink,
  },
  passwordToggle: {
    width: 36,
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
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
  optionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rememberRow: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.field,
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  rememberText: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.ink,
  },
  registerLink: {
    alignItems: "center",
  },
  registerLinkText: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  registerLinkStrong: {
    fontWeight: "700",
    color: colors.ink,
  },
  gradientButtonBorder: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#FC7A9B",
    padding: 2,
    backgroundColor: "#B47EEE",
  },
  loginButton: {
    height: 52,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.primary,
  },
  loginButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.992 }],
  },
  loginButtonContent: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  loginButtonText: {
    color: colors.onPrimary,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "700",
  },
  arrowBadge: {
    position: "absolute",
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  authorizationCard: {
    minHeight: 58,
    borderRadius: 14,
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.hairline,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
  },
  shieldBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7E5C6",
  },
  authorizationText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
    color: colors.inkMuted,
  },
  footer: {
    marginTop: 12,
    alignSelf: "center",
    textAlign: "center",
    fontSize: 10,
    lineHeight: 16,
    color: "#A8A9AD",
  },
});
