import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthScreen } from "./src/screens/AuthScreen";
import { EntryDetailScreen } from "./src/screens/EntryDetailScreen";
import { RecordingScreen } from "./src/screens/RecordingScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";
import { TimelineScreen } from "./src/screens/TimelineScreen";
import { colors } from "./src/theme/colors";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Timeline"
        screenOptions={{
          headerStyle: { backgroundColor: colors.secondary },
          headerTintColor: colors.primary,
          contentStyle: { backgroundColor: colors.secondary },
        }}
      >
        <Stack.Screen
          name="Auth"
          component={AuthScreen}
          options={{ title: "Welcome" }}
        />
        <Stack.Screen
          name="Timeline"
          component={TimelineScreen}
          options={{ title: "My Diary" }}
        />
        <Stack.Screen
          name="Recording"
          component={RecordingScreen}
          options={{ title: "Recording" }}
        />
        <Stack.Screen
          name="EntryDetail"
          component={EntryDetailScreen}
          options={{ title: "Entry Details" }}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: "Settings" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
