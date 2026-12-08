import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppContext } from "../../../context/AppContext";
import useWebRTC from "../../../hooks/useCall";
import { useCall } from "./CallContext";
import AsyncStorage from "@react-native-async-storage/async-storage";

const MediaContext = createContext(null);
const CALL_START_TIME_KEY = "callStartTime";
export const useCallMedia = () => useContext(MediaContext);

export const CallMediaProvider = ({ children }) => {
  const { user } = useContext(AppContext);
  const { call, incoming, callStatus } = useCall();
  const media = useWebRTC();
  const hasStartedRef = useRef(false);
  const [isMuted, setIsMuted] = useState(false);
const [isVideoOn, setIsVideoOn] = useState(true);
const [isSpeaker, setIsSpeaker] = useState(false);

  const isCaller = String(call?.callerId) === String(user?.id);

  useEffect(() => {
  if (callStatus === "active") {
    AsyncStorage.getItem(CALL_START_TIME_KEY)
      .then((s) => { if (!s) AsyncStorage.setItem(CALL_START_TIME_KEY, String(Date.now())); })
      .catch(() => {});
  } else if (["ended", "rejected", "busy", "offline", "missed"].includes(callStatus)) {
    AsyncStorage.removeItem(CALL_START_TIME_KEY).catch(() => {});
  }
}, [callStatus]);

  // start the WebRTC negotiation once per call
  useEffect(() => {
    if (callStatus === "active") {
      if (hasStartedRef.current) return;
      hasStartedRef.current = true;
      if (isCaller) media.startCall();
      else media.acceptIncoming();
    } else if (callStatus !== "ringing") {
      hasStartedRef.current = false;
    }
  }, [callStatus, isCaller]); // eslint-disable-line

  // caller pre-warms the mic while it rings
  useEffect(() => {
    if (callStatus === "ringing" && !incoming && call && isCaller) {
      media.setupMedia().catch((e) => console.warn("[PreWarm] failed:", e.message));
    }
  }, [callStatus, incoming, isCaller]); // eslint-disable-line

  useEffect(() => {
  if (callStatus === "ringing" || callStatus === null) {
    setIsMuted(false);
    setIsVideoOn(true);
    setIsSpeaker(call?.callType === "video");
  }
}, [callStatus, call?.callType]);

const handleToggleMute = useCallback(() => { setIsMuted((p) => !p); media.toggleAudio(); }, [media]);
const handleToggleVideo = useCallback(() => { setIsVideoOn((p) => !p); media.toggleVideo(); }, [media]);
const handleToggleSpeaker = useCallback(() => {
  setIsSpeaker((prev) => {
    const next = !prev;
    media.toggleSpeaker(next);
    return next;
  });
}, [media]);

const value = useMemo(
  () => ({ ...media, isMuted, isVideoOn, isSpeaker, handleToggleMute, handleToggleVideo, handleToggleSpeaker }),
  [media, isMuted, isVideoOn, isSpeaker, handleToggleMute, handleToggleVideo, handleToggleSpeaker],
);

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>;
};