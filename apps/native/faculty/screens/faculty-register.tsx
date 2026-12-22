import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useRef, useState, type RefObject } from "react";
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
import { registerFaculty } from "@/faculty/services/faculty-auth-service";

type Values = {
  name: string;
  facultyId: string;
  email: string;
  password: string;
  confirmPassword: string;
};
type Errors = Partial<Record<keyof Values | "form", string>>;

export default function FacultyRegisterScreen() {
  const insets = useSafeAreaInsets();
  const facultyIdRef = useRef<TextInput | null>(null);
  const emailRef = useRef<TextInput | null>(null);
  const passwordRef = useRef<TextInput | null>(null);
  const confirmRef = useRef<TextInput | null>(null);
  const [values, setValues] = useState<Values>({
    name: "",
    facultyId: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const setValue = (key: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const validate = () => {
    const next: Errors = {};
    if (values.name.trim().length < 2) next.name = "Enter your full name";
    if (!/^[A-Z][A-Z0-9]*-[A-Z][A-Z0-9]*-\d{3}$/.test(values.facultyId.trim().toUpperCase())) {
      next.facultyId = "Enter a faculty ID like GECB-CSE-042";
    }
    if (!values.email.trim()) next.email = "College email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = "Enter a valid college email address";
    }
    if (values.password.length < 8) next.password = "Use at least 8 characters";
    if (!values.confirmPassword) {
      next.confirmPassword = "Confirm your password";
    } else if (values.confirmPassword !== values.password) {
      next.confirmPassword = "Passwords do not match";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleRegister = async () => {
    if (loading || !validate()) return;
    setLoading(true);
    setErrors({});
    try {
      const result = await registerFaculty(
        values.name,
        values.facultyId,
        values.email,
        values.password,
      );
      if (result.ok) {
        router.replace("/faculty-login" as never);
      } else {
        setErrors({ form: result.message });
      }
    } catch {
      setErrors({
        form: "Unable to connect. Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const renderField = ({
    label,
    key,
    placeholder,
    icon,
    ref,
    keyboardType,
    onSubmit,
  }: {
    label: string;
    key: keyof Values;
    placeholder: string;
    icon: keyof typeof Ionicons.glyphMap;
    ref?: RefObject<TextInput | null>;
    keyboardType?: "email-address";
    onSubmit?: () => void;
  }) => (
    <View style={styles.fieldGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.field, errors[key] ? styles.fieldError : null]}>
        <Ionicons
          name={icon}
          size={19}
          color={errors[key] ? "#D92D20" : colors.inkMuted}
        />
        <TextInput
          ref={ref}
          value={values[key]}
          onChangeText={(value) =>
            setValue(
              key,
              key === "facultyId" ? value.toUpperCase() : value,
            )
          }
          placeholder={placeholder}
          placeholderTextColor="#A4A7AE"
          keyboardType={keyboardType}
          autoCapitalize={key === "facultyId" ? "characters" : key === "email" ? "none" : "words"}
          autoComplete={key === "email" ? "email" : key === "name" ? "name" : "off"}
          returnKeyType="next"
          onSubmitEditing={onSubmit}
          style={styles.input}
        />
      </View>
      {errors[key] ? <Text style={styles.fieldErrorText}>{errors[key]}</Text> : null}
    </View>
  );

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={insets.top}
      >
        <ScrollView
          bounces={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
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
              <View style={styles.logoMark}>
                <Ionicons name="school" size={25} color={colors.onPrimary} />
              </View>
              <Text style={styles.brandName}>CampusOS</Text>
              <View style={styles.facultyBadge}>
                <Text style={styles.facultyBadgeText}>FACULTY</Text>
              </View>
            </View>

            <View style={styles.card}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back to faculty login"
                onPress={() => router.back()}
                style={styles.backButton}
              >
                <Ionicons name="arrow-back" size={20} color={colors.ink} />
              </Pressable>

              <Text style={styles.title}>Create Faculty Account</Text>
              <Text style={styles.description}>
                Register for access to the GEC Buxar faculty portal.
              </Text>

              <View style={styles.form}>
                {renderField({
                  label: "Full Name",
                  key: "name",
                  placeholder: "Your full name",
                  icon: "person-outline",
                  onSubmit: () => facultyIdRef.current?.focus(),
                })}
                {renderField({
                  label: "Faculty ID",
                  key: "facultyId",
                  placeholder: "GECB-CSE-042",
                  icon: "id-card-outline",
                  ref: facultyIdRef,
                  onSubmit: () => emailRef.current?.focus(),
                })}
                {renderField({
                  label: "College Email",
                  key: "email",
                  placeholder: "faculty@gecbuxar.ac.in",
                  icon: "mail-outline",
                  ref: emailRef,
                  keyboardType: "email-address",
                  onSubmit: () => passwordRef.current?.focus(),
                })}

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Password</Text>
                  <View style={[styles.field, errors.password ? styles.fieldError : null]}>
                    <Ionicons name="lock-closed-outline" size={19} color={errors.password ? "#D92D20" : colors.inkMuted} />
                    <TextInput
                      ref={passwordRef}
                      value={values.password}
                      onChangeText={(value) => setValue("password", value)}
                      placeholder="Create a password"
                      placeholderTextColor="#A4A7AE"
                      secureTextEntry={!passwordVisible}
                      autoComplete="new-password"
                      autoCapitalize="none"
                      returnKeyType="next"
                      onSubmitEditing={() => confirmRef.current?.focus()}
                      style={styles.input}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={passwordVisible ? "Hide password" : "Show password"}
                      onPress={() => setPasswordVisible((current) => !current)}
                    >
                      <Ionicons name={passwordVisible ? "eye-off-outline" : "eye-outline"} size={20} color={colors.inkMuted} />
                    </Pressable>
                  </View>
                  {errors.password ? <Text style={styles.fieldErrorText}>{errors.password}</Text> : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <View style={[styles.field, errors.confirmPassword ? styles.fieldError : null]}>
                    <Ionicons name="lock-closed-outline" size={19} color={errors.confirmPassword ? "#D92D20" : colors.inkMuted} />
                    <TextInput
                      ref={confirmRef}
                      value={values.confirmPassword}
                      onChangeText={(value) => setValue("confirmPassword", value)}
                      placeholder="Confirm your password"
                      placeholderTextColor="#A4A7AE"
                      secureTextEntry={!confirmVisible}
                      autoComplete="new-password"
                      autoCapitalize="none"
                      returnKeyType="done"
                      onSubmitEditing={() => void handleRegister()}
                      style={styles.input}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={confirmVisible ? "Hide password" : "Show password"}
                      onPress={() => setConfirmVisible((current) => !current)}
                    >
                      <Ionicons name={confirmVisible ? "eye-off-outline" : "eye-outline"} size={20} color={colors.inkMuted} />
                    </Pressable>
                  </View>
                  {errors.confirmPassword ? <Text style={styles.fieldErrorText}>{errors.confirmPassword}</Text> : null}
                </View>

                {errors.form ? (
                  <View style={styles.formError}>
                    <Text selectable style={styles.formErrorText}>{errors.form}</Text>
                  </View>
                ) : null}

                <View style={styles.gradientButtonBorder}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: loading, busy: loading }}
                    disabled={loading}
                    onPress={() => void handleRegister()}
                    style={({ pressed }) => [
                      styles.registerButton,
                      pressed && !loading ? styles.registerButtonPressed : null,
                    ]}
                  >
                    {loading ? (
                      <ActivityIndicator color={colors.onPrimary} />
                    ) : (
                      <View style={styles.registerButtonContent}>
                        <Text style={styles.registerButtonText}>Submit Faculty Registration</Text>
                        <View style={styles.arrowBadge}>
                          <Ionicons name="arrow-forward" size={18} color={colors.primary} />
                        </View>
                      </View>
                    )}
                  </Pressable>
                </View>

                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace("/faculty-login" as never)}
                  style={styles.loginLink}
                >
                  <Text style={styles.loginLinkText}>
                    Already registered? <Text style={styles.loginLinkStrong}>Login</Text>
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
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
    paddingTop: 22,
    paddingBottom: 20,
  },
  branding: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  logoMark: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  brandName: {
    marginLeft: 10,
    fontFamily: fonts.serif,
    fontSize: 25,
    lineHeight: 30,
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
  card: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 18,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.field,
  },
  title: {
    marginTop: 12,
    fontFamily: fonts.serif,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: colors.ink,
  },
  description: {
    marginTop: 5,
    fontSize: 14,
    lineHeight: 21,
    color: colors.inkMuted,
  },
  form: {
    gap: 13,
    marginTop: 18,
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
  gradientButtonBorder: {
    borderRadius: 999,
    borderWidth: 2,
    borderColor: "#FC7A9B",
    padding: 2,
    backgroundColor: "#B47EEE",
  },
  registerButton: {
    height: 52,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.primary,
  },
  registerButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.992 }],
  },
  registerButtonContent: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  registerButtonText: {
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
  loginLink: {
    alignItems: "center",
  },
  loginLinkText: {
    fontSize: 13,
    color: colors.inkMuted,
  },
  loginLinkStrong: {
    fontWeight: "700",
    color: colors.ink,
  },
});
