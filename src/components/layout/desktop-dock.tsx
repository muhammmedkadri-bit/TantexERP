"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, startTransition } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  Wallet,
  Package,
  Settings,
  HelpCircle,
  FileText,
  Receipt,
  Users,
  BarChart3,
  Building2,
  ArrowLeftRight,
  Tags,
  History,
  CreditCard,
  FileDigit,
  type LucideIcon,
} from "lucide-react";
import AnimatedDockDropup, { type DropupOption } from "@/components/ui/animated-dock-dropup";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface SubItem {
  name: string;
  href: string;
  icon?: LucideIcon;
  description?: string;
}

interface NavItem {
  name: string;
  icon: LucideIcon;
  href: string;
  activeRoutes?: string[];
  subItems?: SubItem[];
}

/* ------------------------------------------------------------------ */
/*  Nav Items                                                          */
/* ------------------------------------------------------------------ */

const navItems: NavItem[] = [
  { name: "Dashboard", icon: LayoutDashboard, href: "/", activeRoutes: ["/"] },
  {
    name: "Satışlar",
    icon: ShoppingCart,
    href: "/invoices",
    activeRoutes: ["/invoices", "/offers", "/sales", "/contacts", "/reports"],
    subItems: [
      { name: "Teklifler", href: "/offers", icon: FileText, description: "Satış tekliflerinizi yönetin" },
      { name: "Faturalar", href: "/invoices", icon: Receipt, description: "Kesilen faturaları görüntüleyin" },
      { name: "Müşteriler", href: "/contacts?type=CUSTOMER", icon: Users, description: "Müşteri listesi" },
      { name: "Raporlar", href: "/reports", icon: BarChart3, description: "Satış raporları" },
    ],
  },
  {
    name: "Giderler",
    icon: Wallet,
    href: "/expenses",
    activeRoutes: ["/expenses"],
    subItems: [
      { name: "Tedarikçiler", href: "/expenses/vendors", icon: Users, description: "Tedarikçi listesi" },
      { name: "Alış Faturaları", href: "/expenses/invoices", icon: FileText, description: "Satın alma faturaları" },
      { name: "Maaş ve Giderler", href: "/expenses/general", icon: Wallet, description: "Genel gider takibi" },
      { name: "Gider Raporu", href: "/expenses/reports", icon: BarChart3, description: "Gider analizi" },
    ],
  },
  {
    name: "Stok",
    icon: Package,
    href: "/products",
    activeRoutes: ["/products", "/inventory", "/stock-movements"],
    subItems: [
      { name: "Ürün ve Hizmetler", href: "/products", icon: Package, description: "Tüm ürün ve hizmet listesi" },
      { name: "Depolar", href: "/products/warehouses", icon: Building2, description: "Depo ve şube yönetimi" },
      { name: "Depolar Arası Transfer", href: "/products/transfers", icon: ArrowLeftRight, description: "Stok transferleri" },
      { name: "Fiyat Listeleri", href: "/products/price-lists", icon: Tags, description: "Fiyat ve iskonto şablonları" },
      { name: "Stok Geçmişi", href: "/products/history", icon: History, description: "Giriş, çıkış ve iade logları" },
      { name: "Stok Raporu", href: "/products/reports", icon: BarChart3, description: "Envanter ve maliyet analizi" },
    ],
  },
  {
    name: "Kasa",
    icon: Wallet,
    href: "/finance",
    activeRoutes: ["/finance"],
    subItems: [
      { name: "Kasalar & Bankalar", href: "/finance/accounts", icon: Wallet, description: "Kasa ve banka hesap yönetimi" },
      { name: "Kredi Kartları", href: "/finance/credit-cards", icon: CreditCard, description: "Ticari kredi kartı takibi" },
      { name: "Çek & Senet", href: "/finance/checks", icon: FileText, description: "Alınan ve verilen çek/senet" },
      { name: "Nakit Akış Raporu", href: "/finance/reports", icon: BarChart3, description: "Nakit akış analizi" },
    ],
  },
  {
    name: "Ayarlar",
    icon: Settings,
    href: "/settings",
    activeRoutes: ["/settings"],
    subItems: [
      { name: "Şirket Bilgileri", href: "/settings", icon: Building2, description: "Genel bilgiler ve profil" },
      { name: "Belge Numaralandırma", href: "/settings/documents", icon: FileDigit, description: "Fatura ve teklif numara şablonları" },
      { name: "Kategoriler & Etiketler", href: "/settings/categories", icon: Tags, description: "Sistem etiket yönetimi" },
    ],
  },
  { name: "Yardım", icon: HelpCircle, href: "/help", activeRoutes: ["/help"] },
];

/* ------------------------------------------------------------------ */
/*  Active-state logic                                                 */
/* ------------------------------------------------------------------ */

function isItemActive(item: NavItem, currentPath: string): boolean {
  if (currentPath === "PARENT-" + item.name) return true;
  
  const cleanPath = currentPath.split("?")[0];

  if (item.subItems?.length) {
    return item.subItems.some((sub) => {
      const pathLine = sub.href.split("?")[0];
      return cleanPath === pathLine || cleanPath.startsWith(pathLine + "/");
    });
  }
  if (item.activeRoutes) {
    return item.activeRoutes.some((route) => {
      if (route === "/") return cleanPath === "/";
      return cleanPath.startsWith(route);
    });
  }
  return cleanPath === item.href.split("?")[0];
}

/* ------------------------------------------------------------------ */
/*  Shared inner button content                                        */
/* ------------------------------------------------------------------ */

function DockButton({
  Icon,
  isActive,
  displayText,
  onClick,
}: {
  Icon: LucideIcon;
  isActive: boolean;
  displayText: string;
  onClick?: () => void;
}) {
  return (
    <motion.div
      onClick={onClick}
      className={cn(
        "relative flex items-center h-12 rounded-full cursor-pointer overflow-hidden transition-all duration-[350ms] ease-out",
        isActive
          ? "w-[280px] shadow-md justify-center gap-2"
          : "w-12 justify-center text-muted-foreground hover:text-foreground"
      )}
    >
      {/* Sliding pill background (instant jump because of layoutId) */}
      {isActive && (
        <motion.div
          layoutId="dock-active-pill"
          className="absolute inset-0 rounded-full bg-background shadow-md pointer-events-none z-0"
          transition={{ type: "spring", bounce: 0, duration: 0.4 }}
        />
      )}

      {/* NO LAYOUT PROP inside - CSS transition prevents distortion */}
      <div className="relative z-10 flex items-center justify-center shrink-0 w-6 h-6 pointer-events-none">

        <Icon
          className={cn(
            "size-5 transition-colors duration-200",
            isActive ? "text-foreground" : "text-muted-foreground"
          )}
        />
      </div>

      <AnimatePresence mode="popLayout" initial={false}>
        {isActive && (
          <motion.div
            key="label-wrapper"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={{ type: "spring", bounce: 0, duration: 0.35 }}
            className="relative z-10 overflow-hidden"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={displayText}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -12, opacity: 0, position: "absolute", pointerEvents: "none" }}
                transition={{ type: "spring", bounce: 0, duration: 0.35 }}
                className="block whitespace-nowrap text-sm font-medium"
              >
                {displayText}
              </motion.span>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}


/* ------------------------------------------------------------------ */
/*  Main Component                                                     */
/* ------------------------------------------------------------------ */

export default function DesktopDock() {
  const pathname = usePathname();
  const router = useRouter();

  // Optimistic UI state to ensure sliding starts immediately on click
  // (without waiting for Next.js to finish the route transition)
  const [optimisticPath, setOptimisticPath] = useState(pathname);

  useEffect(() => {
    setOptimisticPath(pathname);
  }, [pathname]);

  return (
    <nav
      id="desktop-dock-nav"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 rounded-full bg-background/80 backdrop-blur-md border border-border/50 shadow-lg shadow-black/10 px-2 py-2"
    >
      {navItems.map((item) => {
        // Evaluate active state based on the immediate fast optimistic path!
        const isActive = isItemActive(item, optimisticPath);

        // Provide generic Parent name if explicitly requested via "PARENT-" prefix
        const isGenericParentHover = optimisticPath === "PARENT-" + item.name;
        
        // Strip query params so /contacts?type=CUSTOMER matches /contacts
        const cleanOptimistic = optimisticPath.split("?")[0];

        let displayText: string;
        if (isGenericParentHover) {
          displayText = item.name;
        } else {
          const activeSubItem =
            item.subItems?.find((sub) => cleanOptimistic === sub.href.split("?")[0]) ??
            item.subItems?.find((sub) => cleanOptimistic.startsWith(sub.href.split("?")[0] + "/"));
          displayText = activeSubItem ? activeSubItem.name : item.name;
        }

        const Icon = item.icon;

        if (item.subItems?.length) {
          return (
            <AnimatedDockDropup
              key={item.href}
              onInteractOutside={(e) => {
                // If the user clicks another dock item while this menu is open, 
                // the mousedown triggers this click-outside handler instantly.
                // If we reset the path immediately, the dock will resize before the mouseup click finishes,
                // causing the neighboring button to move away from the cursor and preventing the click.
                // We fix this by completely ignoring click-outsides that land inside the dock!
                const dockNav = document.getElementById("desktop-dock-nav");
                if (dockNav && dockNav.contains(e.target as Node)) {
                  return; // The other button's onClick will handle the path.
                }
                setOptimisticPath(pathname);
              }}
              options={item.subItems.map((sub): DropupOption => ({
                label: sub.name,
                icon: sub.icon,
                description: sub.description,
                onClick: () => {
                  if (optimisticPath === sub.href) {
                    console.log('Tıklama Yakalandı:', sub.name, '| Hedef:', sub.href, '| Durum: Bloklandı (Spam)');
                    return; // Spam prevention
                  }
                  console.log('Tıklama Yakalandı:', sub.name, '| Hedef:', sub.href, '| Durum: Geçiş Yapılıyor');
                  setOptimisticPath(sub.href); // Instant visual update
                  
                  // Wrap the actual route change in startTransition to prevent 
                  // heavy page renders from freezing the dock transition
                  startTransition(() => {
                    router.push(sub.href);
                  });
                },
              }))}
            >
              <DockButton
                Icon={Icon}
                isActive={isActive}
                displayText={displayText}
                onClick={() => {
                  if (!isActive) {
                    if (optimisticPath === "PARENT-" + item.name) {
                      console.log('Tıklama Yakalandı (Nav):', item.name, '| Hedef: Alt Menü', '| Durum: Bloklandı (Spam)');
                      return; // Spam check
                    }
                    console.log('Tıklama Yakalandı (Nav):', item.name, '| Hedef: Alt Menü', '| Durum: Menü Açılıyor');
                    setOptimisticPath("PARENT-" + item.name);
                  } else {
                    console.log('Tıklama Yakalandı (Nav):', item.name, '| Hedef: Alt Menü', '| Durum: Zaten aktif, Menü Toggle Ediliyor');
                  }
                }}
              />
            </AnimatedDockDropup>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className="block h-full w-full relative z-20"
            onClick={(e) => {
              if (optimisticPath === item.href || isActive) {
                console.log('Tıklama Yakalandı (Link):', item.name, '| Hedef:', item.href, '| Durum: Bloklandı (Spam / Zaten Aktif)');
                e.preventDefault(); // Prevent duplicate work and network requests if already active
                return; 
              }
              console.log('Tıklama Yakalandı (Link):', item.name, '| Hedef:', item.href, '| Durum: Geçiş Yapılıyor');
              e.preventDefault();   // Take over from Next.js built-in instant transition
              
              setOptimisticPath(item.href); // Instant visual UI update
              
              // startTransition allows React to process the optimistic path update
              // synchronously on the main thread FIRST, and demotes the heavy Dashboard
              // route render to background/interruptible priority.
              // This gives the Dock animation time to kick off and interpolate smoothly.
              startTransition(() => {
                router.push(item.href);
              });
            }}
          >
            <DockButton Icon={Icon} isActive={isActive} displayText={displayText} />
          </Link>
        );
      })}
    </nav>
  );
}
