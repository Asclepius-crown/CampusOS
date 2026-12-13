import { Ionicons } from "@expo/vector-icons";
import { useState, type RefObject } from "react";
import { Pressable, StyleSheet, TextInput, type TextInputProps } from "react-native";

import { colors } from "@/constants/theme";
import { AuthField, authFieldColors, authFieldStyles } from "@/components/auth/auth-field";

type PasswordInputProps = {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  autoComplete?: "password" | "new-password" | "current-password";
  returnKeyType?: TextInputProps["returnKeyType"];
  onSubmitEditing?: () => void;
  inputRef?: RefObject<TextInput | null>;
};

export function PasswordInput({
  label,
  placeholder = "Password",
  value,
  onChangeText,
  error,
  autoComplete = "password",
  returnKeyType = "done",
  onSubmitEditing,
  inputRef,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <AuthField label={label} error={error}>
      <Ionicons
        name="lock-closed-outline"
        size={19}
        color={error ? authFieldColors.errorIcon : colors.muted}
      />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={authFieldColors.placeholder}
        secureTextEntry={!visible}
        autoComplete={autoComplete}
        textContentType={autoComplete === "new-password" ? "newPassword" : "password"}
        autoCapitalize="none"
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        style={authFieldStyles.input}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={visible ? "Hide password" : "Show password"}
        hitSlop={8}
        onPress={() => setVisible((current) => !current)}
        style={styles.toggle}
      >
        <Ionicons
          name={visible ? "eye-off-outline" : "eye-outline"}
          size={20}
          color={colors.muted}
        />
      </Pressable>
    </AuthField>
  );
}

const styles = StyleSheet.create({
  toggle: {
    width: 36,
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },
});
