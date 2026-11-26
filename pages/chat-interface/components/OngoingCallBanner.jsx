import AsyncStorage from "@react-native-async-storage/async-storage";
import { ChevronRight, Phone, Video } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

const CALL_START_TIME_KEY = "callStartTime"; // same key CallContainer writes

const fmt = (s) => {
  const h = Math.floor(s / 3600);
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${String(h).padStart(2, "0")}:${m}:${sec}` : `${m}:${sec}`;
};

const OngoingCallBanner = ({ call, callStatus, onPress }) => {
  const [secs, setSecs] = useState(0);
  const startRef = useRef(null);
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withTiming(0.3, { duration: 700, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, []);

  const dotStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: 0.8 + pulse.value * 0.4 }],
  }));

  useEffect(() => {
    if (callStatus !== "active") {
      startRef.current = null;
      setSecs(0);
      return;
    }
    let alive = true;
    const tick = async () => {
      if (!startRef.current) {
        try {
          const s = await AsyncStorage.getItem(CALL_START_TIME_KEY);
          if (s) startRef.current = parseInt(s, 10);
        } catch {}
      }
      if (alive && startRef.current) {
        setSecs(Math.max(0, Math.floor((Date.now() - startRef.current) / 1000)));
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [callStatus]);

  const isVideo = call?.callType === "video";
  const active = callStatus === "active";
  const Icon = isVideo ? Video : Phone;
  const title = active
    ? `Ongoing ${isVideo ? "video" : "voice"} call · ${fmt(secs)}`
    : `Calling ${call?.contact?.name || ""}…`;

  return (
  <View style={{ backgroundColor: active ? "#16a34a" : "#d97706" }}>
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={{
        flexDirection: "row",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 10,
      }}
    >
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#fff", marginRight: 10 }} />
      <Icon size={16} color="#fff" strokeWidth={2} />
      <View style={{ flex: 1, marginLeft: 8 }}>
        <Text numberOfLines={1} style={{ color: "#fff", fontSize: 13, fontWeight: "600" }}>
          {title}
        </Text>
        <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: 11 }}>Tap to return to call</Text>
      </View>
      <ChevronRight size={18} color="#fff" />
    </TouchableOpacity>
  </View>
);
};

export default OngoingCallBanner;