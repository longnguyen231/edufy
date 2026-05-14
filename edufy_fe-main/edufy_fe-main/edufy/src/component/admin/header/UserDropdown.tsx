"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { useAuth } from "@/src/hook/useAuth";
import { signOut as signOutAction } from "@/src/redux/slices/reduce";
import authService from "@/src/service/auth";
import { extractServerMessage } from "@/src/util/error";
import { getKeycloakLoginUrl } from "@/src/lib/keycloak";
import { clearAccessTokenCookie } from "@/src/util/auth-cookie";

const DEFAULT_SIGN_OUT_ERROR = "Đăng xuất thất bại. Vui lòng thử lại.";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const router = useRouter();
  const { isAuthenticated, user, refreshToken, dispatch } = useAuth();

  const displayName = useMemo(() => {
    if (!user) {
      return "Admin User";
    }
    return (
      user.name?.trim() ||
      user.username?.trim() ||
      user.email?.split("@")[0] ||
      "Admin User"
    );
  }, [user]);

  const userEmail = useMemo(() => {
    if (!user) {
      return "admin@edufy.com";
    }
    return user.email || user.username || "admin@edufy.com";
  }, [user]);

  const avatarUrl = useMemo(() => {
    if (!user) {
      return null;
    }
    const candidate =
      (user as { avatar?: string } | null)?.avatar ??
      (user as { avatarUrl?: string } | null)?.avatarUrl ??
      (user as { profilePicture?: string } | null)?.profilePicture ??
      (user as { picture?: string } | null)?.picture ??
      null;
    if (typeof candidate !== "string") {
      return null;
    }
    const trimmed = candidate.trim();
    return trimmed.length > 0 ? trimmed : null;
  }, [user]);

  const initials = useMemo(() => {
    const parts = displayName
      .split(/\s+/)
      .filter(Boolean)
      .map((part: string) => part[0]?.toUpperCase())
      .filter(Boolean);
    if (parts.length === 0) {
      return "A";
    }
    return parts.slice(0, 2).join("");
  }, [displayName]);

  function toggleDropdown(e: React.MouseEvent<HTMLButtonElement, MouseEvent>) {
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  }
  function closeDropdown() {
    setIsOpen(false);
    setSignOutError(null);
  }
  const redirectToKeycloakLogin = () => {
    getKeycloakLoginUrl({ prompt: "login" });
  };
  const finalizeSignOut = () => {
    dispatch(signOutAction());
    clearAccessTokenCookie();
    setIsOpen(false);
    redirectToKeycloakLogin();
  };
  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }

    setSigningOut(true);
    setSignOutError(null);

    try {
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
    } catch (error) {
      console.error("Không thể gọi API đăng xuất:", error);
      setSignOutError(extractServerMessage(error) || DEFAULT_SIGN_OUT_ERROR);
    } finally {
      finalizeSignOut();
      setSigningOut(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <button
        type="button"
        onClick={() => getKeycloakLoginUrl()}
        className="inline-flex h-11 items-center rounded-lg bg-primary px-5 text-sm font-semibold text-white shadow-lg shadow-primary/30 transition-colors hover:bg-primary/90"
      >
        Đăng nhập
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dark:text-gray-400 dropdown-toggle"
      >
        <span className="mr-3 overflow-hidden rounded-full h-11 w-11 bg-gradient-to-br from-orange-400 via-orange-500 to-rose-400">
          {avatarUrl ? (
            <Image
              width={44}
              height={44}
              src={avatarUrl}
              alt="User Avatar"
              className="object-cover"
            />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-sm font-semibold text-white">
              {initials}
            </span>
          )}
        </span>

        <span className="block mr-1 font-medium text-theme-sm">{displayName}</span>

        <svg
          className={`stroke-gray-500 dark:stroke-gray-400 transition-transform duration-200 ${isOpen ? "rotate-180" : ""
            }`}
          width="18"
          height="20"
          viewBox="0 0 18 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-[17px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark"
      >
        <div>
          <span className="block font-medium text-gray-700 text-theme-sm dark:text-gray-400">
            {displayName}
          </span>
          <span className="mt-0.5 block text-theme-xs text-gray-500 dark:text-gray-400">
            {userEmail}
          </span>
        </div>
        
        <button
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex items-center gap-3 px-3 py-2 mt-3 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {signingOut ? (
            <Loader2 className="h-5 w-5 animate-spin fill-gray-500" />
          ) : (
            <svg
              className="fill-gray-500 group-hover:fill-gray-700 dark:group-hover:fill-gray-300"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M15.1007 19.247C14.6865 19.247 14.3507 18.9112 14.3507 18.497L14.3507 14.245H12.8507V18.497C12.8507 19.7396 13.8581 20.747 15.1007 20.747H18.5007C19.7434 20.747 20.7507 19.7396 20.7507 18.497L20.7507 5.49609C20.7507 4.25345 19.7433 3.24609 18.5007 3.24609H15.1007C13.8581 3.24609 12.8507 4.25345 12.8507 5.49609V9.74501L14.3507 9.74501V5.49609C14.3507 5.08188 14.6865 4.74609 15.1007 4.74609L18.5007 4.74609C18.9149 4.74609 19.2507 5.08188 19.2507 5.49609L19.2507 18.497C19.2507 18.9112 18.9149 19.247 18.5007 19.247H15.1007ZM3.25073 11.9984C3.25073 12.2144 3.34204 12.4091 3.48817 12.546L8.09483 17.1556C8.38763 17.4485 8.86251 17.4487 9.15549 17.1559C9.44848 16.8631 9.44863 16.3882 9.15583 16.0952L5.81116 12.7484L16.0007 12.7484C16.4149 12.7484 16.7507 12.4127 16.7507 11.9984C16.7507 11.5842 16.4149 11.2484 16.0007 11.2484L5.81528 11.2484L9.15585 7.90554C9.44864 7.61255 9.44847 7.13767 9.15547 6.84488C8.86248 6.55209 8.3876 6.55226 8.09481 6.84525L3.52309 11.4202C3.35673 11.5577 3.25073 11.7657 3.25073 11.9984Z"
                fill=""
              />
            </svg>
          )}
          {signingOut ? "Đang đăng xuất..." : "Đăng xuất"}
        </button>
        {signOutError && (
          <p className="mt-2 text-xs text-center text-red-500">{signOutError}</p>
        )}
      </Dropdown>
    </div>
  );
}
