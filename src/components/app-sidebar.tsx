"use client";

import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    HelpCircle,
    ChevronsLeft,
    ChevronsRight,
    ChevronDown,
    TrendingUp,
    Users,
    Wallet,
    Settings,
    CreditCard,
    FileText,
    BarChart3,
    FileDigit,
    Tags,
    Building2,
} from "lucide-react";

import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from "@/components/ui/collapsible";

import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarRail,
    useSidebar,
} from "@/components/ui/sidebar";

const navigationGroups = [
    {
        title: "Operasyonlar",
        items: [
            {
                title: "Dashboard",
                url: "/",
                icon: LayoutDashboard,
            },
            {
                title: "Satışlar & Faturalar",
                url: "/invoices",
                icon: ShoppingCart,
            },
            {
                title: "Stok & Ürünler",
                url: "/products",
                icon: Package,
            },
        ],
    },
    {
        title: "Finans & CRM",
        items: [
            {
                title: "Müşteriler & Tedarikçiler",
                url: "/contacts",
                icon: Users,
            },
            {
                title: "Finans Yönetimi",
                icon: Wallet,
                subItems: [
                    {
                        title: "Kasalar & Bankalar",
                        url: "/finance/accounts",
                        icon: Wallet,
                    },
                    {
                        title: "Kredi Kartları",
                        url: "/finance/credit-cards",
                        icon: CreditCard,
                    },
                    {
                        title: "Çek & Senet",
                        url: "/finance/checks",
                        icon: FileText,
                    },
                    {
                        title: "Nakit Akış Raporu",
                        url: "/finance/reports",
                        icon: BarChart3,
                    },
                ],
            },
        ],
    },
];

const secondaryItems = [
    {
        title: "Ayarlar",
        url: "/settings",
        icon: Settings,
        subItems: [
            {
                title: "Şirket Bilgileri",
                url: "/settings",
                icon: Building2,
            },
            {
                title: "Belge Numaralandırma",
                url: "/settings/documents",
                icon: FileDigit,
            },
            {
                title: "Kategoriler",
                url: "/settings/categories",
                icon: Tags,
            },
        ],
    },
    {
        title: "Yardım",
        url: "/help",
        icon: HelpCircle,
    },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
    const { state, toggleSidebar } = useSidebar();

    return (
        <Sidebar className="border-r border-border/40 bg-sidebar sidebar-gradient" collapsible="icon">
            <SidebarHeader className="h-16 flex items-center px-4 border-b border-border/40 transition-all duration-300">
                <div className="flex items-center justify-start gap-3 w-[var(--sidebar-width)] px-1">
                    <div className="size-8 rounded-lg bg-primary flex items-center justify-center shadow-md shadow-primary/10 shrink-0">
                        <span className="text-primary-foreground font-bold text-lg">T</span>
                    </div>
                    <div className="flex flex-col whitespace-nowrap overflow-hidden">
                        <span className="font-bold text-sm tracking-tight leading-none text-foreground">
                            Tantex ERP
                        </span>
                        <span className="text-[9px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">
                            Ön Muhasebe
                        </span>
                    </div>
                </div>
            </SidebarHeader>
            <SidebarContent className="py-2 overflow-x-hidden">
                {navigationGroups.map((group) => (
                    <SidebarGroup key={group.title} className="py-1">
                        <Collapsible defaultOpen className="group/collapsible">
                            <SidebarGroupLabel asChild className="mb-1 cursor-pointer">
                                <CollapsibleTrigger className="hover:text-primary transition-colors flex items-center justify-between w-[var(--sidebar-width)] px-1">
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 transition-colors">
                                        {group.title}
                                    </span>
                                    <ChevronDown className="size-3 mr-4 transition-transform duration-200 group-data-[state=closed]/collapsible:-rotate-90 group-data-[collapsible=icon]:hidden" />
                                </CollapsibleTrigger>
                            </SidebarGroupLabel>
                            <CollapsibleContent>
                                <SidebarGroupContent>
                                    <SidebarMenu className="gap-0.5 px-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
                                        {group.items.map((item) => (
                                            <Collapsible
                                                key={item.title}
                                                asChild
                                                defaultOpen={item.subItems ? typeof window !== 'undefined' && item.subItems.some(sub => window.location.pathname.startsWith(sub.url.split('?')[0])) : false}
                                                className="group/collapsible"
                                            >
                                                <SidebarMenuItem className="w-full">
                                                    {item.subItems ? (
                                                        <>
                                                            <CollapsibleTrigger asChild>
                                                                <SidebarMenuButton
                                                                    tooltip={item.title}
                                                                    className="hover:bg-accent/60 transition-all duration-200 py-3 px-3 h-9 rounded-md"
                                                                >
                                                                    <item.icon className="size-4 shrink-0 text-muted-foreground/80" />
                                                                    <span className="font-medium text-[13px] whitespace-nowrap">{item.title}</span>
                                                                    <ChevronDown className="ml-auto transition-transform duration-200 group-data-[state=closed]/collapsible:-rotate-90" />
                                                                </SidebarMenuButton>
                                                            </CollapsibleTrigger>
                                                            <CollapsibleContent>
                                                                <SidebarMenuSub className="ml-0 border-l-0 px-1.5">
                                                                    {item.subItems.map((subItem) => (
                                                                        <SidebarMenuSubItem key={subItem.title}>
                                                                            <SidebarMenuSubButton
                                                                                asChild
                                                                                isActive={typeof window !== 'undefined' && window.location.pathname === subItem.url}
                                                                                className="hover:bg-accent/60 transition-all duration-200"
                                                                            >
                                                                                <a href={subItem.url} className="flex items-center gap-3">
                                                                                    <subItem.icon className="size-4 shrink-0 text-muted-foreground/60" />
                                                                                    <span className="text-[12px]">{subItem.title}</span>
                                                                                </a>
                                                                            </SidebarMenuSubButton>
                                                                        </SidebarMenuSubItem>
                                                                    ))}
                                                                </SidebarMenuSub>
                                                            </CollapsibleContent>
                                                        </>
                                                    ) : (
                                                        <SidebarMenuButton
                                                            asChild
                                                            isActive={typeof window !== 'undefined' && window.location.pathname === item.url}
                                                            tooltip={item.title}
                                                            className="hover:bg-accent/60 transition-all duration-200 py-3 px-3 h-9 rounded-md"
                                                        >
                                                            <a href={item.url} className="flex items-center gap-3 w-[var(--sidebar-width)] px-1">
                                                                <item.icon className="size-4 shrink-0 text-muted-foreground/80 group-hover:text-primary transition-all duration-200" />
                                                                <span className="font-medium text-[13px] whitespace-nowrap">{item.title}</span>
                                                            </a>
                                                        </SidebarMenuButton>
                                                    )}
                                                </SidebarMenuItem>
                                            </Collapsible>
                                        ))}
                                    </SidebarMenu>
                                </SidebarGroupContent>
                            </CollapsibleContent>
                        </Collapsible>
                    </SidebarGroup>
                ))}

                <SidebarGroup className="py-1 mt-auto">
                    <Collapsible defaultOpen className="group/collapsible">
                        <SidebarGroupLabel asChild className="mb-1 cursor-pointer">
                            <CollapsibleTrigger className="hover:text-primary transition-colors flex items-center justify-between w-[var(--sidebar-width)] px-1">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 transition-colors">
                                    Sistem & Destek
                                </span>
                                <ChevronDown className="size-3 mr-4 transition-transform duration-200 group-data-[state=closed]/collapsible:-rotate-90 group-data-[collapsible=icon]:hidden" />
                            </CollapsibleTrigger>
                        </SidebarGroupLabel>
                        <CollapsibleContent>
                            <SidebarGroupContent>
                                <SidebarMenu className="gap-0.5 px-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
                                    {secondaryItems.map((item) => (
                                        <Collapsible
                                            key={item.title}
                                            asChild
                                            defaultOpen={item.subItems ? typeof window !== 'undefined' && item.subItems.some(sub => window.location.pathname.startsWith(sub.url.split('?')[0])) : false}
                                            className="group/collapsible w-full"
                                        >
                                            <SidebarMenuItem className="w-full">
                                                {item.subItems ? (
                                                    <>
                                                        <CollapsibleTrigger asChild>
                                                            <SidebarMenuButton
                                                                tooltip={item.title}
                                                                className="hover:bg-accent/60 transition-all duration-200 py-3 px-3 h-9 rounded-md"
                                                            >
                                                                <item.icon className="size-4 shrink-0 text-muted-foreground/80" />
                                                                <span className="font-medium text-[13px] whitespace-nowrap">{item.title}</span>
                                                                <ChevronDown className="ml-auto transition-transform duration-200 group-data-[state=closed]/collapsible:-rotate-90" />
                                                            </SidebarMenuButton>
                                                        </CollapsibleTrigger>
                                                        <CollapsibleContent>
                                                            <SidebarMenuSub className="ml-0 border-l-0 px-1.5">
                                                                {item.subItems.map((subItem) => (
                                                                    <SidebarMenuSubItem key={subItem.title}>
                                                                        <SidebarMenuSubButton
                                                                            asChild
                                                                            isActive={typeof window !== 'undefined' && window.location.pathname === subItem.url}
                                                                            className="hover:bg-accent/60 transition-all duration-200"
                                                                        >
                                                                            <a href={subItem.url} className="flex items-center gap-3">
                                                                                <subItem.icon className="size-4 shrink-0 text-muted-foreground/60" />
                                                                                <span className="text-[12px]">{subItem.title}</span>
                                                                            </a>
                                                                        </SidebarMenuSubButton>
                                                                    </SidebarMenuSubItem>
                                                                ))}
                                                            </SidebarMenuSub>
                                                        </CollapsibleContent>
                                                    </>
                                                ) : (
                                                    <SidebarMenuButton
                                                        asChild
                                                        isActive={typeof window !== 'undefined' && window.location.pathname === item.url}
                                                        tooltip={item.title}
                                                        className="hover:bg-accent/60 transition-all duration-200 py-3 px-3 h-9 rounded-md"
                                                    >
                                                        <a href={item.url} className="flex items-center gap-3 w-[var(--sidebar-width)] px-1">
                                                            <item.icon className="size-4 shrink-0 text-muted-foreground/80 group-hover:text-primary transition-all duration-200" />
                                                            <span className="font-medium text-[13px] whitespace-nowrap">{item.title}</span>
                                                        </a>
                                                    </SidebarMenuButton>
                                                )}
                                            </SidebarMenuItem>
                                        </Collapsible>
                                    ))}
                                </SidebarMenu>
                            </SidebarGroupContent>
                        </CollapsibleContent>
                    </Collapsible>
                </SidebarGroup>

                <SidebarGroup className="py-1 border-t border-border/40">
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-0.5 px-2 group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:items-center">
                            <SidebarMenuItem className="w-full">
                                <SidebarMenuButton
                                    onClick={() => toggleSidebar()}
                                    tooltip={state === "expanded" ? "Menüyü Daralt" : "Genişlet"}
                                    className="hover:bg-accent/60 transition-all duration-200 py-3 px-3 h-9 rounded-md"
                                >
                                    <div className="flex items-center gap-3 w-[var(--sidebar-width)] px-1">
                                        <div className="size-4 flex items-center justify-center shrink-0">
                                            {state === "expanded" ? (
                                                <ChevronsLeft className="size-4 text-muted-foreground/80" />
                                            ) : (
                                                <ChevronsRight className="size-4 text-muted-foreground/80" />
                                            )}
                                        </div>
                                        <span className="font-medium text-[13px] whitespace-nowrap">
                                            {state === "expanded" ? "Menüyü Daralt" : "Menüyü Genişlet"}
                                        </span>
                                    </div>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent >

            {/* Premium Footer with User Profile */}
            < div className="p-4 border-t border-border/50 bg-muted/30 h-18" >
                <div className="flex items-center gap-3 w-[var(--sidebar-width)] px-1">
                    <div className="size-10 rounded-full bg-gradient-to-tr from-primary to-primary/60 flex items-center justify-center text-primary-foreground font-bold shadow-sm shrink-0">
                        MK
                    </div>
                    <div className="flex flex-col min-w-0 whitespace-nowrap overflow-hidden">
                        <span className="text-sm font-bold truncate">M. Korkmaz</span>
                        <span className="text-[11px] text-muted-foreground font-medium truncate">Yönetici</span>
                    </div>
                    <div className="ml-auto mr-4 size-2 rounded-full bg-green-500 animate-pulse shrink-0" />
                </div>
            </div >
            <SidebarRail />
        </Sidebar >
    );
}
