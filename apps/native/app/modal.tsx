import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

export default function Modal() {
  return (
    <View className="flex-1 items-center justify-center bg-[#F5F5F5] p-4">
      <Text className="text-lg font-semibold text-[#212123]">Modal Screen</Text>
      <Pressable onPress={() => router.back()} className="mt-4 rounded-full bg-[#151515] px-6 py-2.5">
        <Text className="font-semibold text-white">Close</Text>
      </Pressable>
    </View>
  );
}
