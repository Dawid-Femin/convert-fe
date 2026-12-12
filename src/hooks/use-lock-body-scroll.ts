"use client";

import { useEffect, useRef } from "react";

export function useLockBodyScroll(locked: boolean): void {
  const originalOverflowRef = useRef<string>("");

  useEffect(() => {
    if (locked) {
      originalOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    return () => {
      if (locked) {
        document.body.style.overflow = originalOverflowRef.current;
      }
    };
  }, [locked]);
}
