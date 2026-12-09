import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";

export default function TasksScreen() {
  const insets = useSafeAreaInsets();
  const [uploadedFile, setUploadedFile] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  const handleUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled) return;

      const file = result.assets[0];
      setUploadedFile(file);
      Alert.alert("Timetable Selected", `${file.name} has been selected successfully.`);
    } catch {
      Alert.alert("Upload Error", "Unable to select your timetable. Please try again.");
    }
  };

  const openTimetable = () => {
    if (uploadedFile) {
      Alert.alert("Selected Timetable", uploadedFile.name);
      return;
    }

    void handleUpload();
  };

  return (
    <View className="flex-1 bg-white">
      <StatusBar style="dark" />

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: 24 }}
      >
        <View className="w-full self-center" style={{ maxWidth: 480 }}>
          <View className="px-6 pt-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <Ionicons name="school" size={34} color={colors.green} />
                <Text className="ml-2 text-[23px] font-extrabold text-[#171717]">
                  Campus<Text className="text-[#20C878]">OS</Text>
                </Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                onPress={() => Alert.alert("Notifications", "You're all caught up.")}
                className="relative h-11 w-11 items-center justify-center"
              >
                <Ionicons name="notifications-outline" size={25} color={colors.ink} />
                <View className="absolute right-2 top-1 h-2.5 w-2.5 rounded-full bg-[#20C878]" />
              </Pressable>
            </View>

            <View className="mt-7">
              <Text className="text-[30px] font-extrabold text-[#171717]">Class</Text>
              <Text className="mt-1 text-[15px] text-[#858585]">
                Your academic class resources
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={openTimetable}
            className="mx-5 mt-7 flex-row items-center rounded-[22px] border border-[#E5F5EC] bg-[#EAFBF2] p-4"
          >
            <View className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-[#D7F8E6]">
              <Ionicons name="calendar-outline" size={39} color={colors.green} />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-[18px] font-bold text-[#171717]">Timetable</Text>
              <Text className="mt-1 text-[14px] leading-5 text-[#555B60]">
                View, upload or update{"\n"}your class timetable
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={25} color={colors.ink} />
          </Pressable>

          <View className="mx-5 mt-3 flex-row items-center rounded-[22px] border border-[#E5E7EB] bg-[#F7F8FA] p-4">
            <View className="h-[68px] w-[68px] items-center justify-center rounded-2xl bg-[#E3F9EC]">
              <Ionicons name="cloud-upload-outline" size={39} color={colors.green} />
            </View>
            <View className="ml-4 flex-1">
              <Text className="text-[17px] font-bold text-[#171717]">Upload Timetable</Text>
              <Text
                numberOfLines={2}
                className="mt-1 text-[13px] leading-5 text-[#666666]"
                selectable
              >
                {uploadedFile?.name ?? "Upload or replace your semester timetable"}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => void handleUpload()}
              className="ml-2 flex-row items-center rounded-xl border border-[#20C878] bg-white px-3 py-2.5"
            >
              <Ionicons name="cloud-upload-outline" size={17} color={colors.green} />
              <Text className="ml-1.5 text-[13px] font-semibold text-[#20C878]">Upload</Text>
            </Pressable>
          </View>

          <View className="mx-5 mt-7">
            <Text className="mb-4 text-[23px] font-extrabold text-[#171717]">
              Quick Access
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                Alert.alert(
                  "Academic Calendar",
                  "The academic calendar isn't available yet.",
                )
              }
              className="flex-row items-center rounded-[18px] border border-[#F0F0F0] bg-[#F7F8FA] px-4 py-4"
            >
              <Ionicons name="book-outline" size={27} color={colors.ink} />
              <Text className="ml-4 flex-1 text-[16px] font-bold text-[#171717]">
                Academic Calendar
              </Text>
              <Ionicons name="chevron-forward" size={23} color={colors.ink} />
            </Pressable>
          </View>

          <View className="mt-8 items-center justify-center">
            <View className="relative h-[180px] w-[230px] items-center justify-center">
              <View className="h-[125px] w-[165px] overflow-hidden rounded-[24px] border-[5px] border-[#B7F2D1] bg-[#E8FAF0]">
                <View className="h-7 w-full bg-[#20C878]" />
                <View className="flex-row flex-wrap justify-center gap-2 px-3 py-3">
                  {Array.from({ length: 12 }, (_, index) => (
                    <View
                      key={index}
                      className="h-5 w-6 rounded-md bg-[#D1F5E1]"
                    />
                  ))}
                </View>
              </View>

              <View className="absolute left-[55px] top-3 h-8 w-3 rounded-full border-[4px] border-[#20C878] bg-white" />
              <View className="absolute right-[55px] top-3 h-8 w-3 rounded-full border-[4px] border-[#20C878] bg-white" />
              <View className="absolute bottom-1 right-4 h-[75px] w-[75px] items-center justify-center rounded-full border-[6px] border-[#20C878] bg-white">
                <Ionicons name="time-outline" size={45} color={colors.green} />
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
