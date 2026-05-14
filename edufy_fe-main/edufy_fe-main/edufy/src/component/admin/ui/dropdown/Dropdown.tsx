"use client";
import type React from "react";
import { useEffect, useRef, useState } from "react";

interface DropdownProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export const Dropdown: React.FC<DropdownProps> = ({
  isOpen,
  onClose,
  children,
  className = "",
}) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  // Keep component mounted; hide with CSS to avoid unmount race conditions
  return (
    <>
      {/* Overlay to capture outside clicks; rendered only when open */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-transparent"
          onMouseDown={onClose}
          aria-hidden="true"
        />
      )}

      <div
        ref={dropdownRef}
        className={`absolute z-40 right-0 mt-2 rounded-xl border border-gray-200 bg-white shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark ${className}`}
        style={{ display: isOpen ? "block" : "none" }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </>
  );
};
