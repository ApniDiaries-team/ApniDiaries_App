// context/ScrollContext.tsx
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

const ScrollContext = createContext({
  isScrolling: false,
  handleScroll: () => {},
});

export const ScrollProvider = ({ children }) => {
  const [isScrolling, setIsScrolling] = useState(false);
  const isScrollingRef = useRef(false);
  const timerRef = useRef(null);

  const handleScroll = useCallback(() => {
    if (!isScrollingRef.current) {
      isScrollingRef.current = true;
      setIsScrolling(true);
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      isScrollingRef.current = false;
      setIsScrolling(false);
    }, 150);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value = useMemo(
    () => ({ isScrolling, handleScroll }),
    [isScrolling, handleScroll],
  );

  return (
    <ScrollContext.Provider value={value}>
      {children}
    </ScrollContext.Provider>
  );
};

export const useScroll = () => useContext(ScrollContext);
