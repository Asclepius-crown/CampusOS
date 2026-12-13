import { Ionicons } from "@expo/vector-icons";
import type { RefObject } from "react";
import { TextInput, type TextInputProps } from "react-native";

import { colors } from "@/constants/theme";
import { AuthField, authFieldColors, authFieldStyles } from "@/components/auth/auth-field";

const ICONS = {
  mail: "mail-outline",
  hash: "pricetag-outline",
  user: "person-outline",
} as const;

type AuthInputProps = {
  label?: string;
  placeholder?: string;
  icon?: keyof typeof ICONS;
  value: string;
  onChangeText: (text: string) => void;
  error?: string;
  keyboardType?: TextInputProps["keyboardType"];
  autoComplete?: TextInputProps["autoComplete"];
  autoCapitalize?: TextInputProps["autoCapitalize"];
  returnKeyType?: TextInputProps["returnKeyType"];
  onSubmitEditing?: () => void;
  inputRef?: RefObject<TextInput | null>;
};

export function AuthInput({
  label,
  placeholder,
  icon = "mail",
  value,
  onChangeText,
  error,
  keyboardType = "default",
  autoComplete,
  autoCapitalize = "none",
  returnKeyType = "next",
  onSubmitEditing,
  inputRef,
}: AuthInputProps) {
  return (
    <AuthField label={label} error={error}>
      <Ionicons
        name={ICONS[icon]}
        size={19}
        color={error ? authFieldColors.errorIcon : colors.muted}
      />
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={authFieldColors.placeholder}
        keyboardType={keyboardType}
        autoComplete={autoComplete}
        autoCapitalize={autoCapitalize}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        style={authFieldStyles.input}
      />
    </AuthField>
  );
}
