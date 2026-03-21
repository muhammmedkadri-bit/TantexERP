"use client";

import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useRef, useState, Suspense } from "react";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopoverArrow,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
    LayoutDashboard,
    Users,
    ShoppingCart,
    Package,
    Wallet,
    Settings,
    HelpCircle,
    FileText,
    Receipt,
    BarChart3,
    DollarSign,
    Building2,
    ArrowLeftRight,
    Tags,
    History,
    CreditCard,
    FileDigit,
} from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DockItem {
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    href: string;
    isExpandable?: boolean;
    activeRoutes?: string[];
}

const dockItems: DockItem[] = [
    {
        title: "Dashboard",
        icon: LayoutDashboard,
        href: "/",
        activeRoutes: ["/"],
    },
    {
        title: "Satışlar & Faturalar",
        icon: ShoppingCart,
        href: "/invoices",
        isExpandable: true,
        activeRoutes: ["/invoices", "/offers", "/sales", "/contacts", "/reports"],
    },
    {
        title: "Giderler",
        icon: Wallet,
        href: "/expenses",
        isExpandable: true,
        activeRoutes: ["/expenses", "/expenses/vendors"],
    },
    {
        title: "Stok & Ürünler",
        icon: Package,
        href: "/products",
        isExpandable: true,
        activeRoutes: ["/products", "/inventory", "/stock-movements"],
    },
    {
        title: "Kasa & Banka",
        icon: Wallet,
        href: "/finance",
        isExpandable: true,
        activeRoutes: ["/finance"],
    },
    {
        title: "Ayarlar",
        icon: Settings,
        href: "/settings",
        activeRoutes: ["/settings", "/settings/documents", "/settings/categories"],
    },
    {
        title: "Yardım",
        icon: HelpCircle,
        href: "/help",
        activeRoutes: ["/help"],
    },
];

interface MenuItem {
    title: string;
    icon: any;
    href: string;
    description: string;
}

const salesMenuItems: MenuItem[] = [
    {
        title: "Teklifler",
        icon: FileText,
        href: "/offers",
        description: "Satış tekliflerinizi yönetin",
    },
    {
        title: "Faturalar",
        icon: Receipt,
        href: "/invoices",
        description: "Kesilen faturaları görüntüleyin",
    },
    {
        title: "Müşteriler",
        icon: Users,
        href: "/contacts?type=CUSTOMER",
        description: "Müşteri listesi",
    },
    {
        title: "Raporlar",
        icon: BarChart3,
        href: "/reports",
        description: "Satış raporları",
    },
];

const expensesMenuItems: MenuItem[] = [
    {
        title: "Tedarikçiler",
        icon: Users,
        href: "/expenses/vendors",
        description: "Tedarikçi listesi",
    },
    {
        title: "Alış Faturaları",
        icon: FileText,
        href: "/expenses/invoices",
        description: "Satın alma faturaları",
    },
    {
        title: "Maaş ve Giderler",
        icon: Wallet,
        href: "/expenses/general",
        description: "Genel gider takibi",
    },
    {
        title: "Gider Raporu",
        icon: BarChart3,
        href: "/expenses/reports",
        description: "Gider analizi",
    },
];

const productsMenuItems: MenuItem[] = [
    {
        title: "Ürün ve Hizmetler",
        icon: Package,
        href: "/products",
        description: "Tüm ürün ve hizmet listesi",
    },
    {
        title: "Depolar",
        icon: Building2,
        href: "/products/warehouses",
        description: "Depo ve şube yönetimi",
    },
    {
        title: "Depolar Arası Transfer",
        icon: ArrowLeftRight,
        href: "/products/transfers",
        description: "Stok transfer işlemleri",
    },
    {
        title: "Fiyat ve İskonto Listeleri",
        icon: Tags,
        href: "/products/price-lists",
        description: "Fiyat listeleri ve hazır iskonto şablonları",
    },
    {
        title: "Stok Hareket Geçmişi",
        icon: History,
        href: "/products/history",
        description: "Giriş, çıkış ve iade logları",
    },
    {
        title: "Stok Raporu",
        icon: BarChart3,
        href: "/products/reports",
        description: "Envanter ve maliyet analizi",
    },
];

const financeMenuItems: MenuItem[] = [
    {
        title: "Kasalar & Bankalar",
        icon: Wallet,
        href: "/finance/accounts",
        description: "Kasa ve banka hesap yönetimi",
    },
    {
        title: "Kredi Kartları",
        icon: CreditCard,
        href: "/finance/credit-cards",
        description: "Ticari kredi kartı takibi",
    },
    {
        title: "Çek & Senet",
        icon: FileText,
        href: "/finance/checks",
        description: "Alınan ve verilen çek/senet",
    },
    {
        title: "Nakit Akış Raporu",
        icon: BarChart3,
        href: "/finance/reports",
        description: "Gelir, gider ve nakit akış analizi",
    },
];

const settingsMenuItems: MenuItem[] = [
    {
        title: "Şirket Bilgileri",
        icon: Building2,
        href: "/settings",
        description: "Genel bilgiler ve profil",
    },
    {
        title: "Belge Numaralandırma",
        icon: FileDigit,
        href: "/settings/documents",
        description: "Fatura ve teklif numara şablonları",
    },
    {
        title: "Kategoriler & Etiketler",
        icon: Tags,
        href: "/settings/categories",
        description: "Sistem etiket yönetimi",
    },
];

interface DockIconProps {
    item: DockItem;
    mouseX: any;
    onOpenChange?: (open: boolean) => void;
    isLocked?: boolean;
}

function ExpensesDockIcon({ item, mouseX, onOpenChange, isLocked }: DockIconProps) {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [open, setOpen] = useState(false);

    const isActive = item.activeRoutes?.some(route => {
        if (route === "/") return pathname === "/";
        return pathname.startsWith(route);
    }) ?? false;

    const isMenuItemActive = (href: string) => {
        if (href.includes("?")) {
            const [path, query] = href.split("?");
            const queryParams = new URLSearchParams(query);
            let allParamsMatch = true;
            queryParams.forEach((value, key) => {
                if (searchParams.get(key) !== value) allParamsMatch = false;
            });
            return pathname === path && allParamsMatch;
        }
        return pathname === href || pathname.startsWith(href + "/");
    };

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (onOpenChange) onOpenChange(isOpen);
    };

    const distance = useTransform(mouseX, (val: number) => {
        const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
        return val - bounds.x - bounds.width / 2;
    });

    const baseWidth = isActive ? 52 : 44;
    const hoverWidth = isActive ? 68 : 64;
    const widthSync = useTransform(distance, [-150, 0, 150], [baseWidth, hoverWidth, baseWidth]);
    const targetWidth = open ? 80 : (isLocked ? 44 : widthSync);
    const width = useSpring(targetWidth as any, { mass: 0.1, stiffness: 150, damping: 12 });
    const y = isActive ? -3 : 0;

    return (
        <motion.div
            ref={ref}
            style={{ width, y }}
            animate={{ y }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
            <Popover open={open} onOpenChange={handleOpenChange}>
                <TooltipProvider delayDuration={0}>
                    <Tooltip>
                        <PopoverTrigger asChild>
                            <TooltipTrigger asChild>
                                <button className="flex aspect-square w-full items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border/40 shadow-lg hover:shadow-xl transition-shadow relative focus:outline-none">
                                    <item.icon className={`size-5 md:size-5 ${isActive ? 'text-primary' : 'text-foreground'}`} />
                                    {isActive && (
                                        <motion.div
                                            layoutId="active-indicator"
                                            className="absolute -bottom-1 size-2 rounded-full bg-primary shadow-lg shadow-primary/50"
                                            transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                        />
                                    )}
                                </button>
                            </TooltipTrigger>
                        </PopoverTrigger>
                        <TooltipContent side="top" className="mb-2">
                            <p>{item.title}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <PopoverContent
                    side="top"
                    className="w-64 p-2 bg-background/95 backdrop-blur-md border-border/50 shadow-2xl mb-2"
                    sideOffset={16}
                >
                    <PopoverArrow width={12} height={6} className="fill-background/95 border-t border-l border-border/50" />
                    <div className="space-y-1">
                        {expensesMenuItems.map((menuItem) => (
                            <Link
                                key={menuItem.title}
                                href={menuItem.href}
                                onClick={() => handleOpenChange(false)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${isMenuItemActive(menuItem.href) ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}
                            >
                                <menuItem.icon className="size-4" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{menuItem.title}</p>
                                    <p className="text-xs text-muted-foreground">{menuItem.description}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </PopoverContent>
            </Popover>
        </motion.div>
    );
}

function SalesDockIcon({ item, mouseX, onOpenChange, isLocked }: DockIconProps) {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [open, setOpen] = useState(false);

    const isActive = item.activeRoutes?.some(route => {
        if (route === "/") return pathname === "/";
        return pathname.startsWith(route);
    }) ?? false;

    const isMenuItemActive = (href: string) => {
        if (href.includes("?")) {
            const [path, query] = href.split("?");
            const queryParams = new URLSearchParams(query);
            let allParamsMatch = true;
            queryParams.forEach((value, key) => {
                if (searchParams.get(key) !== value) allParamsMatch = false;
            });
            return pathname === path && allParamsMatch;
        }
        return pathname === href;
    };

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (onOpenChange) onOpenChange(isOpen);
    };

    const distance = useTransform(mouseX, (val: number) => {
        const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
        return val - bounds.x - bounds.width / 2;
    });

    const baseWidth = isActive ? 52 : 44;
    const hoverWidth = isActive ? 68 : 64;
    const widthSync = useTransform(distance, [-150, 0, 150], [baseWidth, hoverWidth, baseWidth]);
    const targetWidth = open ? 80 : (isLocked ? 44 : widthSync);
    const width = useSpring(targetWidth as any, { mass: 0.1, stiffness: 150, damping: 12 });
    const y = isActive ? -3 : 0;

    return (
        <motion.div
            ref={ref}
            style={{ width, y }}
            animate={{ y }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
            <Popover open={open} onOpenChange={handleOpenChange}>
                <TooltipProvider delayDuration={0}>
                    <Tooltip>
                        <PopoverTrigger asChild>
                            <TooltipTrigger asChild>
                                <button className="flex aspect-square w-full items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border/40 shadow-lg hover:shadow-xl transition-shadow relative focus:outline-none">
                                    <item.icon className={`size-5 md:size-5 ${isActive ? 'text-primary' : 'text-foreground'}`} />
                                    {isActive && (
                                        <motion.div
                                            layoutId="active-indicator"
                                            className="absolute -bottom-1 size-2 rounded-full bg-primary shadow-lg shadow-primary/50"
                                            transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                        />
                                    )}
                                </button>
                            </TooltipTrigger>
                        </PopoverTrigger>
                        <TooltipContent side="top" className="mb-2">
                            <p>{item.title}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <PopoverContent
                    side="top"
                    className="w-64 p-2 bg-background/95 backdrop-blur-md border-border/50 shadow-2xl mb-2"
                    sideOffset={16}
                >
                    <PopoverArrow width={12} height={6} className="fill-background/95 border-t border-l border-border/50" />
                    <div className="space-y-1">
                        {salesMenuItems.map((menuItem) => (
                            <Link
                                key={menuItem.title}
                                href={menuItem.href}
                                onClick={() => handleOpenChange(false)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${isMenuItemActive(menuItem.href) ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}
                            >
                                <menuItem.icon className="size-4" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{menuItem.title}</p>
                                    <p className="text-xs text-muted-foreground">{menuItem.description}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </PopoverContent>
            </Popover>
        </motion.div>
    );
}

function ProductsDockIcon({ item, mouseX, onOpenChange, isLocked }: DockIconProps) {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    const isActive = item.activeRoutes?.some(route => {
        if (route === "/") return pathname === "/";
        return pathname.startsWith(route);
    }) ?? false;

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (onOpenChange) onOpenChange(isOpen);
    };

    const distance = useTransform(mouseX, (val: number) => {
        const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
        return val - bounds.x - bounds.width / 2;
    });

    const baseWidth = isActive ? 52 : 44;
    const hoverWidth = isActive ? 68 : 64;
    const widthSync = useTransform(distance, [-150, 0, 150], [baseWidth, hoverWidth, baseWidth]);
    const targetWidth = open ? 80 : (isLocked ? 44 : widthSync);
    const width = useSpring(targetWidth as any, { mass: 0.1, stiffness: 150, damping: 12 });
    const y = isActive ? -3 : 0;

    return (
        <motion.div
            ref={ref}
            style={{ width, y }}
            animate={{ y }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
            <Popover open={open} onOpenChange={handleOpenChange}>
                <TooltipProvider delayDuration={0}>
                    <Tooltip>
                        <PopoverTrigger asChild>
                            <TooltipTrigger asChild>
                                <button className="flex aspect-square w-full items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border/40 shadow-lg hover:shadow-xl transition-shadow relative focus:outline-none">
                                    <item.icon className={`size-5 md:size-5 ${isActive ? 'text-primary' : 'text-foreground'}`} />
                                    {isActive && (
                                        <motion.div
                                            layoutId="active-indicator"
                                            className="absolute -bottom-1 size-2 rounded-full bg-primary shadow-lg shadow-primary/50"
                                            transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                        />
                                    )}
                                </button>
                            </TooltipTrigger>
                        </PopoverTrigger>
                        <TooltipContent side="top" className="mb-2">
                            <p>{item.title}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <PopoverContent
                    side="top"
                    className="w-64 p-2 bg-background/95 backdrop-blur-md border-border/50 shadow-2xl mb-2"
                    sideOffset={16}
                >
                    <PopoverArrow width={12} height={6} className="fill-background/95 border-t border-l border-border/50" />
                    <div className="space-y-1">
                        {productsMenuItems.map((menuItem) => (
                            <Link
                                key={menuItem.title}
                                href={menuItem.href}
                                onClick={() => handleOpenChange(false)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${pathname === menuItem.href ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}
                            >
                                <menuItem.icon className="size-4" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{menuItem.title}</p>
                                    <p className="text-xs text-muted-foreground">{menuItem.description}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </PopoverContent>
            </Popover>
        </motion.div>
    );
}

function FinanceDockIcon({ item, mouseX, onOpenChange, isLocked }: DockIconProps) {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    const isActive = item.activeRoutes?.some(route => {
        if (route === "/") return pathname === "/";
        return pathname.startsWith(route);
    }) ?? false;

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (onOpenChange) onOpenChange(isOpen);
    };

    const distance = useTransform(mouseX, (val: number) => {
        const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
        return val - bounds.x - bounds.width / 2;
    });

    const baseWidth = isActive ? 52 : 44;
    const hoverWidth = isActive ? 68 : 64;
    const widthSync = useTransform(distance, [-150, 0, 150], [baseWidth, hoverWidth, baseWidth]);
    const targetWidth = open ? 80 : (isLocked ? 44 : widthSync);
    const width = useSpring(targetWidth as any, { mass: 0.1, stiffness: 150, damping: 12 });
    const y = isActive ? -3 : 0;

    return (
        <motion.div
            ref={ref}
            style={{ width, y }}
            animate={{ y }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
            <Popover open={open} onOpenChange={handleOpenChange}>
                <TooltipProvider delayDuration={0}>
                    <Tooltip>
                        <PopoverTrigger asChild>
                            <TooltipTrigger asChild>
                                <button className="flex aspect-square w-full items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border/40 shadow-lg hover:shadow-xl transition-shadow relative focus:outline-none">
                                    <item.icon className={`size-5 md:size-5 ${isActive ? 'text-primary' : 'text-foreground'}`} />
                                    {isActive && (
                                        <motion.div
                                            layoutId="active-indicator"
                                            className="absolute -bottom-1 size-2 rounded-full bg-primary shadow-lg shadow-primary/50"
                                            transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                        />
                                    )}
                                </button>
                            </TooltipTrigger>
                        </PopoverTrigger>
                        <TooltipContent side="top" className="mb-2">
                            <p>{item.title}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                <PopoverContent
                    side="top"
                    className="w-64 p-2 bg-background/95 backdrop-blur-md border-border/50 shadow-2xl mb-2"
                    sideOffset={16}
                >
                    <PopoverArrow width={12} height={6} className="fill-background/95 border-t border-l border-border/50" />
                    <div className="space-y-1">
                        {financeMenuItems.map((menuItem) => (
                            <Link
                                key={menuItem.title}
                                href={menuItem.href}
                                onClick={() => handleOpenChange(false)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${pathname === menuItem.href ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}
                            >
                                <menuItem.icon className="size-4" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{menuItem.title}</p>
                                    <p className="text-xs text-muted-foreground">{menuItem.description}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </PopoverContent>
            </Popover>
        </motion.div>
    );
}

function DockIcon({ item, mouseX, isLocked }: { item: DockItem; mouseX: any; isLocked?: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();

    const isActive = item.activeRoutes?.some(route => {
        if (route === "/") return pathname === "/";
        return pathname.startsWith(route);
    }) ?? false;

    const distance = useTransform(mouseX, (val: number) => {
        const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
        return val - bounds.x - bounds.width / 2;
    });

    const baseWidth = isActive ? 52 : 44;
    const hoverWidth = isActive ? 68 : 64;
    const widthSync = useTransform(distance, [-150, 0, 150], [baseWidth, hoverWidth, baseWidth]);
    const targetWidth = isLocked ? 44 : widthSync;
    const width = useSpring(targetWidth as any, { mass: 0.1, stiffness: 150, damping: 12 });
    const y = isActive ? -3 : 0;

    return (
        <TooltipProvider delayDuration={0}>
            <Tooltip>
                <TooltipTrigger asChild>
                    <motion.div
                        ref={ref}
                        style={{ width, y }}
                        animate={{ y }}
                        transition={{ type: "spring", stiffness: 300, damping: 20 }}
                    >
                        <Link
                            href={item.href}
                            className="flex aspect-square w-full items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border/40 shadow-lg hover:shadow-xl transition-shadow relative focus:outline-none"
                        >
                            <item.icon className={`size-5 md:size-5 ${isActive ? 'text-primary' : 'text-foreground'}`} />
                            {isActive && (
                                <motion.div
                                    layoutId="active-indicator"
                                    className="absolute -bottom-1 size-2 rounded-full bg-primary shadow-lg shadow-primary/50"
                                    transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                />
                            )}
                        </Link>
                    </motion.div>
                </TooltipTrigger>
                <TooltipContent side="top" className="mb-2">
                    <p>{item.title}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

function SettingsDockIcon({ item, mouseX, onOpenChange, isLocked }: DockIconProps) {
    const ref = useRef<HTMLDivElement>(null);
    const pathname = usePathname();
    const [open, setOpen] = useState(false);

    const isActive = item.activeRoutes?.some(route => {
        if (route === "/") return pathname === "/";
        return pathname.startsWith(route);
    }) ?? false;

    const handleOpenChange = (isOpen: boolean) => {
        setOpen(isOpen);
        if (onOpenChange) onOpenChange(isOpen);
    };

    const distance = useTransform(mouseX, (val: number) => {
        const bounds = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
        return val - bounds.x - bounds.width / 2;
    });

    const baseWidth = isActive ? 52 : 44;
    const hoverWidth = isActive ? 68 : 64;
    const widthSync = useTransform(distance, [-150, 0, 150], [baseWidth, hoverWidth, baseWidth]);
    const targetWidth = open ? 80 : (isLocked ? 44 : widthSync);
    const width = useSpring(targetWidth as any, { mass: 0.1, stiffness: 150, damping: 12 });
    const y = isActive ? -3 : 0;

    return (
        <motion.div
            ref={ref}
            style={{ width, y }}
            animate={{ y }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
            <Popover open={open} onOpenChange={handleOpenChange}>
                <TooltipProvider delayDuration={0}>
                    <Tooltip>
                        <PopoverTrigger asChild>
                            <TooltipTrigger asChild>
                                <button className="flex aspect-square w-full items-center justify-center rounded-full bg-background/80 backdrop-blur-sm border border-border/40 shadow-lg hover:shadow-xl transition-shadow relative focus:outline-none">
                                    <item.icon className={`size-5 ${isActive ? 'text-primary' : 'text-foreground'}`} />
                                    {isActive && (
                                        <motion.div
                                            layoutId="active-indicator"
                                            className="absolute -bottom-1 size-2 rounded-full bg-primary shadow-lg shadow-primary/50"
                                            transition={{ type: "spring", stiffness: 350, damping: 30 }}
                                        />
                                    )}
                                </button>
                            </TooltipTrigger>
                        </PopoverTrigger>
                        <TooltipContent side="top" className="mb-2">
                            <p>{item.title}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>

                <PopoverContent
                    side="top"
                    className="w-64 p-2 bg-background/95 backdrop-blur-md border-border/50 shadow-2xl mb-2"
                    sideOffset={16}
                >
                    <PopoverArrow width={12} height={6} className="fill-background/95 border-t border-l border-border/50" />
                    <div className="space-y-1">
                        {settingsMenuItems.map((menuItem) => (
                            <Link
                                key={menuItem.title}
                                href={menuItem.href}
                                onClick={() => handleOpenChange(false)}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors ${pathname === menuItem.href ? "bg-primary/10 text-primary" : "hover:bg-muted"}`}
                            >
                                <menuItem.icon className="size-4" />
                                <div className="flex-1">
                                    <p className="text-sm font-medium">{menuItem.title}</p>
                                    <p className="text-xs text-muted-foreground">{menuItem.description}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </PopoverContent>
            </Popover>
        </motion.div>
    );
}

function DockInner() {
    const mouseX = useMotionValue(Infinity);
    const [isLocked, setIsLocked] = useState(false);

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isLocked) mouseX.set(e.pageX);
    };

    const handleOpenChange = (open: boolean) => {
        setIsLocked(open);
        if (open) mouseX.set(Infinity);
    };

    return (
        <motion.div
            onMouseMove={handleMouseMove}
            onMouseLeave={() => mouseX.set(Infinity)}
            className="fixed bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex h-14 md:h-16 items-end gap-2 md:gap-4 rounded-full border border-border/40 bg-background/10 px-3 md:px-4 pb-2 md:pb-3 backdrop-blur-md shadow-2xl w-[90%] max-w-2xl md:w-auto"
        >
            {dockItems.map((item) => {
                if (item.href === "/expenses") {
                    return <ExpensesDockIcon key={item.href} item={item} mouseX={mouseX} onOpenChange={handleOpenChange} isLocked={isLocked} />;
                }
                if (item.href === "/invoices") {
                    return <SalesDockIcon key={item.href} item={item} mouseX={mouseX} onOpenChange={handleOpenChange} isLocked={isLocked} />;
                }
                if (item.href === "/products") {
                    return <ProductsDockIcon key={item.href} item={item} mouseX={mouseX} onOpenChange={handleOpenChange} isLocked={isLocked} />;
                }
                if (item.href === "/finance") {
                    return <FinanceDockIcon key={item.href} item={item} mouseX={mouseX} onOpenChange={handleOpenChange} isLocked={isLocked} />;
                }
                if (item.href === "/settings") {
                    return <SettingsDockIcon key={item.href} item={item} mouseX={mouseX} onOpenChange={handleOpenChange} isLocked={isLocked} />;
                }
                return <DockIcon key={item.href} item={item} mouseX={mouseX} isLocked={isLocked} />;
            })}
        </motion.div>
    );
}

export function Dock() {
    return (
        <Suspense fallback={null}>
            <DockInner />
        </Suspense>
    );
}
