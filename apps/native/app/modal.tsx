import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

export default function Modal() {
  return (
    <View className="flex-1 items-center justify-center bg-white p-4">
      <Text className="text-lg font-semibold text-[#171717]">Modal Screen</Text>
      <Pressable onPress={() => router.back()} className="mt-4 rounded-full bg-[#20C878] px-5 py-2">
        <Text className="font-semibold text-white">Close</Text>
      </Pressable>
    </View>
  );
}
