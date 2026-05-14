"use client";

import { RefObject, useMemo, useSyncExternalStore } from "react";

function subscribe(callback: (e: Event) => void) {
  if (typeof window !== "undefined") {
    window.addEventListener("resize", callback);
    return () => {
      window.removeEventListener("resize", callback);
    };
  }
  return () => { };
}

function useSize(ref: RefObject<HTMLElement>) {
  const getSnapshot = () => ({
    width: ref.current?.offsetWidth ?? 0,
    height: ref.current?.offsetHeight ?? 0,
  });

  const getServerSnapshot = () => ({ width: 0, height: 0 });

  const size = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return useMemo(() => size, [size]);
}

export { useSize };
