import { Link, Stack } from "expo-router";
import { Text, View } from "react-native";

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: "Not Found" }} />
      <View className="flex-1 items-center justify-center bg-white p-4">
        <Text className="text-lg font-semibold text-[#171717]">Page Not Found</Text>
        <Link href="/" className="mt-2 text-[#20C878]">
          Go Home
        </Link>
      </View>
    </>
  );
}
