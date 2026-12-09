import { useState } from "react";
import { Text, View, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { PlaceholderScreen } from "@/components/dashboard/placeholder-screen";
import { authClient } from "@/lib/auth-client";
import { queryClient } from "@/utils/trpc";

export default function ProfileScreen() {
  const { data: session } = authClient.useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const name = session?.user.name ?? "CampusOS user";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const signOut = async () => {
    setIsSigningOut(true);
    setSignOutError("");
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            queryClient.clear();
            router.replace("/login");
          },
          onError: ({ error }) => {
            setSignOutError(error.message);
          },
        },
      });
    } catch {
      setSignOutError("Check your connection and try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <PlaceholderScreen
      icon="person-outline"
      title="Profile"
      description="Your student profile and account settings will live here."
    >
      <View className="mt-6 items-center rounded-[28px] bg-[#F6F7F9] px-5 py-8">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-[#20C878]">
          <Text className="text-[24px] font-semibold text-white">{initials || "U"}</Text>
        </View>
        <Text className="mt-4 text-[20px] font-semibold text-[#171717]">{name}</Text>
        {session?.user.email ? (
          <Text className="mt-1 text-center text-[13px] text-[#858585]">
            {session.user.email}
          </Text>
        ) : null}
        {signOutError ? (
          <Text selectable className="mt-2 text-center text-[13px] text-red-600">
            {signOutError}
          </Text>
        ) : null}

        {/* Logout button */}
        <View style={{ marginTop: 24, width: "100%", alignItems: "center" }}>
          <TouchableOpacity
            style={{
              backgroundColor: "#FF3B30",
              borderRadius: 8,
              padding: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
            }}
            disabled={isSigningOut}
            onPress={() => void signOut()}
          >
            {isSigningOut ? null : <Ionicons name="log-out" size={20} color="white" />}
            <Text style={{ marginLeft: 8, color: "white", fontFamily: "Inter_500Medium" }}>
              {isSigningOut ? "Logging out..." : "Log Out"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </PlaceholderScreen>
  );
}
