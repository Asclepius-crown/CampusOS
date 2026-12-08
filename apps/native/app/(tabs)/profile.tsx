import { Text, View, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { PlaceholderScreen } from "@/components/dashboard/placeholder-screen";
import { student } from "@/data/dashboard-data";

export default function ProfileScreen() {
  return (
    <PlaceholderScreen
      icon="person-outline"
      title="Profile"
      description="Your student profile and account settings will live here."
    >
      <View className="mt-6 items-center rounded-[28px] bg-[#F6F7F9] px-5 py-8">
        <View className="h-20 w-20 items-center justify-center rounded-full bg-[#20C878]">
          <Text className="text-[24px] font-semibold text-white">{student.initials}</Text>
        </View>
        <Text className="mt-4 text-[20px] font-semibold text-[#171717]">{student.name}</Text>
        <Text className="mt-1 text-center text-[13px] text-[#858585]">
          {student.department}
        </Text>
        <Text className="text-[13px] text-[#858585]">{student.semester}</Text>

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
            onPress={() => alert("Log out pressed")}
          >
            <Ionicons name="log-out" size={20} color="white" />
            <Text style={{ marginLeft: 8, color: "white", fontFamily: "Inter_500Medium" }}>Log Out</Text>
          </TouchableOpacity>
        </View>
      </View>
    </PlaceholderScreen>
  );
}
