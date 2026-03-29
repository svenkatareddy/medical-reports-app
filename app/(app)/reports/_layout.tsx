import React from 'react';
import { Stack } from 'expo-router';
import { colors, fontWeight, fontSize } from '@/constants/theme';

export default function ReportsLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: {
          fontWeight: fontWeight.semibold,
          fontSize: fontSize.md,
          color: colors.textPrimary,
        },
        headerShadowVisible: false,
        headerBackTitleVisible: false,
        contentStyle: {
          backgroundColor: colors.background,
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'My Reports',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="upload"
        options={{
          title: 'Upload Report',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="[id]"
        options={{
          title: 'Report Details',
          headerShown: true,
        }}
      />
    </Stack>
  );
}
