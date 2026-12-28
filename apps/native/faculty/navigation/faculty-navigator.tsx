import { Stack } from "expo-router";

export function FacultyNavigator() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        freezeOnBlur: true,
      }}
    >
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="subjects" />
      <Stack.Screen name="faculty-attendance" />
      <Stack.Screen name="timetable" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="notices" />
      <Stack.Screen name="notes" />
      <Stack.Screen name="upload-note" />
      <Stack.Screen name="assignments" />
      <Stack.Screen name="new-task" />
      <Stack.Screen name="publish-notice" />
    </Stack>
  );
}
