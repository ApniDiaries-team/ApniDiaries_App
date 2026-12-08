import { Stack, usePathname } from "expo-router";
import { StatusBar } from "react-native";
import "react-native-get-random-values";
import { SafeAreaProvider } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";
import BottomNavBar from "../components/BottomNavBar";
import NavBar from "../components/NavBar";
import PushNotificationBridge from "../components/PushNotificationBridge";
import { Palette } from "../constants/theme";
import AppContextProvider from "../context/AppContext";
import { DarkModeProvider, useDarkMode } from "../context/DarkModeContext";
import { NotificationProvider } from "../context/NotificationContext";
import { ScrollProvider } from "../context/ScrollContext";
import "../global.css";
import { CallProvider } from "../pages/call-interface/context/CallContext";
import { CallMediaProvider } from "../pages/call-interface/context/CallMediaProvider";

const HIDE_NAV_ROUTES_EXACT = ["/", "/home", "/login", "/signup", "/forgot-password", "/forgotPassword"];
const HIDE_NAV_ROUTES_INCLUDES = ["/chat-interface", "/calls"];
const renderNavHeader = () => <NavBar />;

function AppStatusBar({ pathname }: { pathname: string }) {
  const { isDarkMode } = useDarkMode();
  const immersiveSplash = pathname === "/home";
  return (
    <StatusBar
      barStyle={immersiveSplash || isDarkMode ? "light-content" : "dark-content"}
      backgroundColor={immersiveSplash ? "transparent" : isDarkMode ? Palette.dark.surface : Palette.light.surface}
      translucent={immersiveSplash}
    />
  );
}

function RootNavigationShell() {
  const pathname = usePathname();
  const shouldHideNav =
    HIDE_NAV_ROUTES_EXACT.includes(pathname) ||
    HIDE_NAV_ROUTES_INCLUDES.some((route) => pathname.includes(route));

  return (
    <>
      <AppStatusBar pathname={pathname} />
      <Stack
        screenOptions={{
          headerShown: !shouldHideNav,
          header: renderNavHeader,
          animation: "fade_from_bottom",
          animationDuration: 190,
          gestureEnabled: true,
          freezeOnBlur: true,
        }}
      >
        <Stack.Screen
          name="index"
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="(public)"
          options={{ headerShown: false }}
        />
        <Stack.Screen name="(protected)" />
      </Stack>
      {!shouldHideNav && <BottomNavBar />}
      <Toast />
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DarkModeProvider>
        <AppContextProvider>
          <PushNotificationBridge />
          <NotificationProvider>
            <ScrollProvider>
              <CallProvider>
                <CallMediaProvider>
                  <RootNavigationShell />
                </CallMediaProvider>
              </CallProvider>
            </ScrollProvider>
          </NotificationProvider>
        </AppContextProvider>
      </DarkModeProvider>
    </SafeAreaProvider>
  );
}
