"use client";
import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/src/context/admin/SidebarContext";
import { useAuth } from "@/src/hook/useAuth";
import { GraduationCap, MessageCircle, Trash2Icon } from "lucide-react";
import {
  CalenderIcon,
  ChevronDownIcon,
  HorizontaLDots,
  GroupIcon,
  PieChartIcon,
  UserCircleIcon,
  DocsIcon,
  DollarLineIcon,
} from "@/src/icons/index";
import {
  FINANCE_DEFAULT_ROUTE,
  SCHEDULE_DEFAULT_ROUTE,
  CUSTOMER_DEFAULT_ROUTE,
  resolveAdminScope,
  type AdminScope,
} from "@/src/util/admin-access";


type NavSubItem = {
  name: string;
  path: string;
  pro?: boolean;
  new?: boolean;
  allowedRoles?: AdminScope[];
};

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  allowedRoles?: AdminScope[];
  subItems?: NavSubItem[];
};

const DEFAULT_ALLOWED_ROLES: AdminScope[] = ["admin"];

const navItems: NavItem[] = [
  {
    icon: <PieChartIcon />,
    name: "Biểu đồ",
    path: "/admin",
    allowedRoles: ["admin", "schedule"],
  },
  {
    icon: <GraduationCap />,
    name: "Học viên",
    allowedRoles: ["admin", "schedule"],
    subItems: [{ name: "Danh sách học viên", path: "/admin/students", pro: false }],
  },
  {
    icon: <DocsIcon />,
    name: "Quản lý CV",
    path: "/admin/cv-management",
    allowedRoles: ["admin", "schedule"],
  },
  {
    icon: <DocsIcon />,
    name: "Feedback",
    path: "/admin/feedbacks",
    allowedRoles: ["admin", "schedule"],
  },
  {
    icon: <MessageCircle className="h-5 w-5" />,
    name: "Hỗ trợ",
    path: "/admin/supports",
    allowedRoles: ["admin", "customer"],
  },
  {
    icon: <UserCircleIcon />,
    name: "Tài khoản",
    path: "/admin/accounts",
    allowedRoles: ["admin", "account"],
  },
  {
    icon: <DocsIcon />,
    name: "Khối lớp",
    path: "/admin/grades",
    allowedRoles: ["admin", "schedule"],
  },
  {
    icon: <DocsIcon />,
    name: "Môn học",
    path: "/admin/subjects",
    allowedRoles: ["admin", "schedule"],
  },
  {
    icon: <CalenderIcon />,
    name: "Lịch học",
    path: "/admin/sessions",
    allowedRoles: ["admin", "schedule"],
  },
  {
    icon: <GroupIcon />,
    name: "Gia sư",
    allowedRoles: ["admin", "schedule"],
    subItems: [
      { name: "Danh sách gia sư", path: "/admin/tutors", pro: false },
    ],
  },
  {
    icon: <DollarLineIcon />,
    name: "Tài chính",
    allowedRoles: ["admin", "finance"],
    subItems: [
      { name: "Doanh thu", path: "/admin/revenues", pro: false, allowedRoles: ["admin", "finance"] },
      { name: "Biểu đồ tài chính", path: "/admin", pro: false, allowedRoles: ["admin", "finance"] },
      { name: "Hoàn tiền cho học sinh", path: "/admin/refunds", pro: false, allowedRoles: ["admin", "finance"] },
      { name: "Hoàn tiền cho gia sư", path: "/admin/tutor-refunds", pro: false, allowedRoles: ["admin", "finance"] },
      { name: "Gói đăng ký gia sư", path: "/admin/subscription-plans", pro: false, allowedRoles: ["admin", "finance"] },
    ],
  },
  {
    icon: <DollarLineIcon />,
    name: "Đơn thanh toán",
    path: "/admin/orders",
    allowedRoles: ["admin", "finance"],
  },
  {
    icon: <DollarLineIcon />,
    name: "Giao dịch",
    path: "/admin/transactions",
    allowedRoles: ["admin", "finance"],
  },
  {
    icon: <DocsIcon />,
    name: "Tin tức",
    path: "/admin/news",
    allowedRoles: ["admin", "schedule"],
  },
  {
    icon: <DocsIcon />,
    name: "Hợp đồng",
    path: "/admin/contracts",
    allowedRoles: ["admin", "finance"],
  },
  {
    icon: <Trash2Icon />,
    name: "Thùng rác",
    path: "/admin/recycle-bin",
    allowedRoles: ["admin", "finance","schedule"],
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const pathname = usePathname();
  const { user } = useAuth();
  const adminScope = resolveAdminScope(user);

  const isRoleAllowed = useCallback(
    (roles?: AdminScope[]) => {
      if (!adminScope) {
        return false;
      }
      const scopes = roles && roles.length > 0 ? roles : DEFAULT_ALLOWED_ROLES;
      return scopes.includes(adminScope);
    },
    [adminScope],
  );

  const filterNavItems = useCallback(
    (items: NavItem[]): NavItem[] => {
      return items
        .map((item) => {
          if (!isRoleAllowed(item.allowedRoles)) {
            return null;
          }
          if (item.subItems) {
            const visibleSubItems = item.subItems
              .filter((subItem) => isRoleAllowed(subItem.allowedRoles ?? item.allowedRoles))
              .map((subItem) => ({ ...subItem }));
            if (visibleSubItems.length === 0) {
              return item.path ? { ...item, subItems: undefined } : null;
            }
            return { ...item, subItems: visibleSubItems };
          }
          return { ...item };
        })
        .filter(Boolean) as NavItem[];
    },
    [isRoleAllowed],
  );

  const filteredMainMenuItems = useMemo(() => filterNavItems(navItems), [filterNavItems]);

  const renderMenuItems = (navItems: NavItem[]) => (
    <ul className="flex flex-col gap-4">
      {navItems.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index)}
              className={`menu-item group  ${openSubmenu === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
                } cursor-pointer ${!isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
                }`}
            >
              <span
                className={` ${openSubmenu === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                  }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className={`menu-item-text`}>{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200  ${openSubmenu === index
                      ? "rotate-180 text-brand-500"
                      : ""
                    }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                href={nav.path}
                className={`menu-item group ${isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                  }`}
              >
                <span
                  className={`${isActive(nav.path)
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                    }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className={`menu-item-text`}>{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[index] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu === index
                    ? `${subMenuHeight[index]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      href={subItem.path}
                      className={`menu-dropdown-item ${isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                        }`}
                    >
                      {subItem.name}
                      <span className="flex items-center gap-1 ml-auto">
                        {subItem.new && (
                          <span
                            className={`ml-auto ${isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                              } menu-dropdown-badge `}
                          >
                            new
                          </span>
                        )}
                        {subItem.pro && (
                          <span
                            className={`ml-auto ${isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                              } menu-dropdown-badge `}
                          >
                            pro
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<number | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<number, number>>({});
  const subMenuRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // const isActive = (path: string) => path === pathname;
  const isActive = useCallback((path: string) => path === pathname, [pathname]);

  useEffect(() => {
    // Check if the current path matches any submenu item
    let submenuMatched = false;
    filteredMainMenuItems.forEach((nav, index) => {
      if (nav.subItems) {
        nav.subItems.forEach((subItem) => {
          if (isActive(subItem.path)) {
            setOpenSubmenu(index);
            submenuMatched = true;
          }
        });
      }
    });

    // If no submenu item matches, close the open submenu
    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [filteredMainMenuItems, isActive]);

  useEffect(() => {
    // Set the height of the submenu items when the submenu is opened
    if (openSubmenu !== null) {
      const key = openSubmenu;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number) => {
    setOpenSubmenu((prevOpenSubmenu) => (prevOpenSubmenu === index ? null : index));
  };

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
        ${isExpanded || isMobileOpen
          ? "w-[290px]"
          : isHovered
            ? "w-[290px]"
            : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex  ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
          }`}
      >
        <Link
          href={
            adminScope === "finance"
              ? FINANCE_DEFAULT_ROUTE
              : adminScope === "schedule"
                ? SCHEDULE_DEFAULT_ROUTE
                : adminScope === "customer"
                  ? CUSTOMER_DEFAULT_ROUTE
                  : "/admin"
          }
          className="flex items-center space-x-2 transition-colors hover:opacity-80"
        >
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <GraduationCap className="h-8 w-8 text-primary" />
              <span className="font-montserrat text-2xl font-black text-primary">Edufy Admin</span>
            </>
          ) : (
            <GraduationCap className="h-8 w-8 text-primary" />
          )}
        </Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${!isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                  }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              {renderMenuItems(filteredMainMenuItems)}
            </div>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
