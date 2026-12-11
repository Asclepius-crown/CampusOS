import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Not Found" }} />
      <View className="flex-1 items-center justify-center bg-[#F5F5F5] p-4">
        <Text className="text-lg font-semibold text-[#212123]">Page Not Found</Text>
        <Link href="/" className="mt-2 font-medium text-[#151515] underline">
          Go Home
        </Link>
      </View>
    </>
  );
}
