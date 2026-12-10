import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { colors } from "@/constants/theme";

export default function PasswordInput({
  label,
  placeholder = "Password",
  value,
  onChangeText,
  error,
  autoComplete = "password",
  returnKeyType = "done",
  onSubmitEditing,
  inputRef,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, error && styles.fieldError]}>
        <Ionicons name="lock-closed-outline" size={19} color={error ? "#D92D20" : colors.muted} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#A4A7AE"
          secureTextEntry={!visible}
          autoComplete={autoComplete}
          textContentType={autoComplete}
          autoCapitalize="none"
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          hitSlop={8}
          onPress={() => setVisible((current) => !current)}
          style={styles.toggle}
        >
          <Ionicons name={visible ? "eye-off-outline" : "eye-outline"} size={20} color={colors.muted} />
        </Pressable>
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
  toggle: {
    width: 36,
    height: 44,
    alignItems: "flex-end",
    justifyContent: "center",
  },
  error: {
    fontSize: 12,
    lineHeight: 16,
    color: "#D92D20",
  },
});