import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@/constants/theme";

const icons = { mail: "mail-outline", hash: "pricetag-outline", user: "person-outline" };

export default function AuthInput({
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
}) {
  const iconName = icons[icon] || icons.mail;

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, error && styles.fieldError]}>
        <Ionicons name={iconName} size={19} color={error ? "#D92D20" : colors.muted} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#A4A7AE"
          keyboardType={keyboardType}
          autoComplete={autoComplete}
          autoCapitalize={autoCapitalize}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          style={styles.input}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  input: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 16,
    color: colors.ink,
  },
  error: {
    fontSize: 12,
    lineHeight: 16,
    color: "#D92D20",
  },
});