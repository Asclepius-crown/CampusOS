import "@/global.css";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from "@expo-google-fonts/inter";
import { Newsreader_500Medium } from "@expo-google-fonts/newsreader";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { AnimatedSplashScreen } from "@/components/splash-screen";
import { colors } from "@/constants/theme";
import { AppThemeProvider } from "@/contexts/app-theme-context";
import { OcriaProvider } from "@/contexts/ocria-context";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/utils/trpc";

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 250, fade: true });

export const unstable_settings = {
  anchor: "(tabs)",
};

function StackLayout() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.canvas }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
        freezeOnBlur: true,
        animation: Platform.OS === "android" ? "slide_from_right" : "default",
      }}
    >
      <Stack.Protected guard={!session} redirectTo="/(tabs)">
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="forgot-password" />
        <Stack.Screen name="verify-otp" />
        <Stack.Screen name="reset-password" />
      </Stack.Protected>
      <Stack.Screen name="registration-success" />
      <Stack.Protected guard={!!session} redirectTo="/login">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="subject-details" />
        <Stack.Screen name="result" options={{ headerShown: false }} />
        <Stack.Screen name="attendance" options={{ headerShown: false }} />
        <Stack.Screen
          name="self-attendance"
          options={{
            headerShown: false,
            animation: "slide_from_left",
            gestureEnabled: true,
            gestureDirection: "horizontal",
          }}
        />
        <Stack.Screen name="syllabus" options={{ headerShown: true, title: "Syllabus" }} />
        <Stack.Screen
          name="previous-year-questions"
          options={{ headerShown: true, title: "Previous Year Questions" }}
        />
        <Stack.Screen
          name="pyq-viewer"
          options={{ headerShown: true, title: "Question Paper" }}
        />
      </Stack.Protected>
      <Stack.Screen name="modal" options={{ headerShown: true, title: "Modal", presentation: "modal" }} />
    </Stack>
  );
}

export default function Layout() {
  const [showSplash, setShowSplash] = useState(true);
  useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Newsreader_500Medium,
  });

  const handleSplashReady = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardProvider>
          <AppThemeProvider>
            <OcriaProvider>
              <StatusBar style="dark" />
              <View style={{ flex: 1 }}>
                <StackLayout />
                {showSplash ? (
                  <AnimatedSplashScreen
                    onReady={handleSplashReady}
                    onFinish={handleSplashFinish}
                  />
                ) : null}
              </View>
            </OcriaProvider>
          </AppThemeProvider>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
