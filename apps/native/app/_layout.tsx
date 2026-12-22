import "@/global.css";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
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
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.canvas,
        }}
      >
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
      <Stack.Screen name="faculty-login" />
      <Stack.Screen name="faculty-register" />
      <Stack.Screen name="faculty-forgot-password" />
      <Stack.Screen name="(faculty)" />
      <Stack.Protected guard={!session} redirectTo="/(tabs)">
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
      </Stack.Protected>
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
        <Stack.Screen name="pyq-viewer" options={{ headerShown: false, title: "Question Paper" }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function Layout() {
  const [showSplash, setShowSplash] = useState(true);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Newsreader_500Medium,
  });

  const handleSplashReady = useCallback(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontError, fontsLoaded]);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardProvider>
          <OcriaProvider>
            <StatusBar style="dark" />
            <View style={{ flex: 1 }}>
              <StackLayout />
              {showSplash ? (
                <AnimatedSplashScreen onReady={handleSplashReady} onFinish={handleSplashFinish} />
              ) : null}
            </View>
          </OcriaProvider>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
