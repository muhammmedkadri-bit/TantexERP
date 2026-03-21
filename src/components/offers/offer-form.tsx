"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { AnimatedButton } from "@/components/ui/animated-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form } from "@/components/ui/form";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Plus, Trash2, Save, User, Check, Search, Mail, Phone, Building2, UserCheck, UserPlus, Package, MapPin, X, Pencil, FileSignature, CalendarIcon, Hourglass, Tags, Coins, CalendarClock, IdCard, Map, MapPinned, Landmark, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { calculateDocumentTotals } from "@/lib/utils/math";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { createOffer } from "@/lib/actions/offers";
import { toast } from "sonner";
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";
import { PriceListPanel } from "@/components/invoices/price-discount-panel";
import { ContactQuickCreateDialog, type QuickContact } from "@/components/contacts/contact-quick-create-dialog";

interface Contact {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    district?: string | null;
    taxNumber?: string | null;
}

interface Product {
    id: string;
    name: string;
    sellingPrice: any;
    taxRate: any;
}

interface OfferFormProps {
    contacts: Contact[];
    products: Product[];
    priceLists: any[];
    initialOfferNumber?: string;
}

interface OfferItem {
    productId: string;
    productName: string;
    isNewProduct?: boolean;
    quantity: number | "";
    unit?: string;
    unitPrice: number | "";
    basePrice?: number | null;
    taxRate: number;
    // Line item discounts
    discount1?: number | "";
    discount1Type?: "PERCENT" | "AMOUNT";
    discount2?: number | "";
    discount2Type?: "PERCENT" | "AMOUNT";
    discount3?: number | "";
    discount3Type?: "PERCENT" | "AMOUNT";
    withholdingRate?: number | "";
    // PHASE 1: Yeni alanlar — Açıklama, ÖTV, ÖİV
    description?: string;
    showDescription?: boolean;
    otv?: number | "";
    otvType?: "PERCENT" | "AMOUNT";
    showOtv?: boolean;
    oiv?: number | "";
    oivType?: "PERCENT" | "AMOUNT";
    showOiv?: boolean;
    // UI visibility toggles
    showDisc1?: boolean;
    showDisc2?: boolean;
    showDisc3?: boolean;
    showWithholding?: boolean;
}

interface UnitPriceInputProps {
    item: any;
    index: number;
    updateItem: (index: number, key: any, value: any) => void;
    handleUnitPriceBlur: (index: number, val: number) => void;
    priceListId?: string;
}

const UnitPriceInput = ({ item, index, updateItem, handleUnitPriceBlur, priceListId }: UnitPriceInputProps) => {
    const [focused, setFocused] = useState(false);
    const [localVal, setLocalVal] = useState("");
    const focusValueRef = useRef<number | null>(null);

    const formatValue = (val: number | string | undefined | null) => {
        if (val === undefined || val === null || val === "" || Number(val) === 0) return "";
        const num = Number(val);
        if (isNaN(num)) return "";
        return new Intl.NumberFormat("tr-TR", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 10,
        }).format(num);
    };

    useEffect(() => {
        if (!focused) {
            setLocalVal(formatValue(item.unitPrice));
        }
    }, [item.unitPrice, focused]);

    return (
        <div className="relative w-full">
            <Input
                type="text"
                placeholder={focused ? "" : "0,00"}
                className={`h-9 text-center shadow-none focus-visible:ring-1 font-medium text-foreground text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-all ${focused && priceListId && priceListId !== 'default' ? 'pb-3.5 pt-0.5' : ''}`}
                value={focused ? localVal : formatValue(item.unitPrice)}
                onFocus={() => {
                    setFocused(true);
                    const base = item.basePrice != null ? Number(item.basePrice) : Number(item.unitPrice ?? 0);
                    const finalBase = isNaN(base) ? 0 : base;
                    focusValueRef.current = finalBase;
                    
                    if (finalBase === 0) {
                        setLocalVal("");
                    } else {
                        setLocalVal(formatValue(finalBase).replace(/\./g, ""));
                    }
                }}
                onChange={(e) => {
                    let rawVal = e.target.value;
                    rawVal = rawVal.replace(/[^0-9,]/g, '');
                    
                    const parts = rawVal.split(',');
                    if (parts.length > 2) {
                        rawVal = parts[0] + ',' + parts.slice(1).join('');
                    }
                    
                    setLocalVal(rawVal);
                }}
                onBlur={() => {
                    setFocused(false);
                    const parsed = parseFloat(localVal.replace(',', '.'));
                    const finalParsed = isNaN(parsed) ? 0 : Math.max(0, parsed);

                    if (focusValueRef.current !== null && finalParsed === focusValueRef.current) {
                        return; 
                    }
                    handleUnitPriceBlur(index, finalParsed);
                }}
            />
            {priceListId && priceListId !== "default" && focused && (
                <div className="absolute bottom-[3px] w-full flex justify-center pointer-events-none">
                    <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 text-[7px] font-bold px-1.5 py-[1px] rounded-sm tracking-wider uppercase">
                        HAM FİYAT
                    </span>
                </div>
            )}
        </div>
    );
};


export function OfferForm({ contacts, products, priceLists, initialOfferNumber }: OfferFormProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [offerNumber, setOfferNumber] = useState(initialOfferNumber || "");
    const [contactId, setContactId] = useState("");
    const [customerQuery, setCustomerQuery] = useState("");
    const [openCustomer, setOpenCustomer] = useState(false);
    
    // Hızlı Cari Oluştur State
    const [quickCreateOpen, setQuickCreateOpen] = useState(false);
    const [quickCreateInitialName, setQuickCreateInitialName] = useState("");

    // Price List State
    const defaultPriceListId = priceLists.find(pl => pl.isDefault)?.id || "";
    const [priceListId, setPriceListId] = useState<string>(defaultPriceListId);
    const [localPriceLists, setLocalPriceLists] = useState<any[]>(priceLists);

    // Currency and Payment Terms
    const [currency, setCurrency] = useState<string>("TRY");
    const [paymentTerms, setPaymentTerms] = useState<string>("0");

    const [customDueDate, setCustomDueDate] = useState<Date | undefined>(undefined);

    const [validUntil, setValidUntil] = useState("");

    // Withholding State (used in payload, totals calc, and UI toggle)
    const [withholdingRate, setWithholdingRate] = useState<number | "">("");
    const [showWithholding, setShowWithholding] = useState(false);

    // Dialog state for row discounts
    const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);
    const closeDiscountDialog = () => setActiveRowIndex(null);

    // Initialize values on client side to prevent hydration mismatch
    useEffect(() => {
        const date = new Date();
        date.setDate(date.getDate() + 30); // Default: 30 days from now
        setValidUntil(date.toISOString().split('T')[0]);
    }, []);

    // Zod Schema (Sınır değerleri eklendi)
    const offerSchema = z.object({
        tevkifatRate: z.number().optional(),
        generalDiscount: z.union([z.number(), z.literal("")]).optional(),
        generalDiscountType: z.string().optional(),
        currency: z.string().default("TRY"),
        title: z.string().optional(),
        notes: z.string().optional(),
        // Gelecekte react-hook-form ile birleştirildiğinde devreye girecek array boundary
        items: z.array(z.any()).min(1, "En az bir kalem eklemelisiniz").optional()
    });

    const form = useForm({
        resolver: zodResolver(offerSchema),
        defaultValues: {
            tevkifatRate: 0,
            generalDiscount: "",
            generalDiscountType: "PERCENT",
            currency: "TRY",
            title: "",
            notes: "",
            items: [
                { productId: "", productName: "", quantity: 1, unit: "Adet", unitPrice: 0, taxRate: 0 }
            ]
        },
    });

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: "items"
    });

    // We watch the items to calculate totals. This runs whenever items change 
    const watchedItems = useWatch({
        control: form.control,
        name: "items"
    }) as OfferItem[];

    const [showGeneralDiscount, setShowGeneralDiscount] = useState(false);

    const [openComboboxIndex, setOpenComboboxIndex] = useState<number | null>(null);

    const addItem = () => {
        append({
            productId: "",
            productName: "",
            isNewProduct: false,
            quantity: 1,
            unit: "Adet",
            unitPrice: 0,
            taxRate: 0,
            discount1: "",
            discount1Type: "PERCENT",
            discount2: "",
            discount2Type: "PERCENT",
            discount3: "",
            discount3Type: "PERCENT",
            // New fields
            description: "",
            showDescription: false,
            otv: "",
            otvType: "PERCENT",
            showOtv: false,
            oiv: "",
            oivType: "PERCENT",
            showOiv: false,
        } as any);
    };

    const removeItem = (index: number) => {
        if (fields.length > 1) {
            remove(index);
        }
    };

    const updateItem = (index: number, field: keyof OfferItem, value: any) => {
        form.setValue(`items.${index}.${field}` as any, value);

        // Auto-fill price and tax when product is selected
        if (field === "productId") {
            const product = products.find(p => p.id === value);
            if (product) {
                const calculatedPrice = calculatePrice(product.id, priceListId);
                form.setValue(`items.${index}.unitPrice` as any, calculatedPrice);
                form.setValue(`items.${index}.taxRate` as any, Number(product.taxRate ?? 0));
                form.setValue(`items.${index}.productName` as any, product.name);
            }
        }
    };

    // Price calculation helper
    const calculatePrice = (productId: string, currentPriceListId: string) => {
        const product = products.find(p => p.id === productId);
        if (!product) return 0;

        let finalPrice = Number(product.sellingPrice);
        if (!currentPriceListId || currentPriceListId === "default") return finalPrice;

        const priceList = localPriceLists.find(pl => pl.id === currentPriceListId);
        if (!priceList) return finalPrice;

        // Check for specific item override
        const overrideItem = (product as any).priceListItems?.find((item: any) => item.priceListId === currentPriceListId);
        if (overrideItem) return Number(overrideItem.price);

        // Apply dynamic adjustment
        if (priceList.type === "DYNAMIC" && priceList.adjustmentRate) {
            const rate = Number(priceList.adjustmentRate);
            finalPrice = finalPrice * (1 + rate / 100);
        }

        return finalPrice;
    };

    const applyPriceListToValue = (val: number, currentPriceListId: string) => {
        if (!currentPriceListId || currentPriceListId === "default") return val;
        const pl = localPriceLists.find((p: any) => p.id === currentPriceListId);
        if (!pl || !pl.adjustmentRate) return val;
        let newP = val;
        const rate = Number(pl.adjustmentRate);
        if (pl.type === "FIXED") newP = val + rate;
        if (pl.type === "DYNAMIC") newP = val * (1 + rate / 100);
        return Number(newP.toFixed(4));
    };

    const handleUnitPriceBlur = (index: number, enteredVal: number) => {
        if (isNaN(enteredVal)) return;

        form.setValue(`items.${index}.basePrice` as any, enteredVal);

        if (priceListId && priceListId !== 'default') {
            const adjustedPrice = applyPriceListToValue(enteredVal, priceListId);
            form.setValue(`items.${index}.unitPrice` as any, adjustedPrice);
        } else {
            form.setValue(`items.${index}.unitPrice` as any, enteredVal);
        }
    };

    // Handle price list changes
    const handlePriceListChange = (newPriceListId: string) => {
        setPriceListId(newPriceListId);

        // Update all existing item prices
        watchedItems.forEach((item, index) => {
            if (item.productId) {
                const newPrice = calculatePrice(item.productId, newPriceListId);
                form.setValue(`items.${index}.unitPrice` as any, newPrice);
                
                const product = products.find((p: any) => p.id === item.productId);
                if (product) {
                    form.setValue(`items.${index}.basePrice` as any, Number(product.sellingPrice) || 0);
                }
            } else if (item.basePrice && item.basePrice > 0) {
                const bluredPrice = applyPriceListToValue(item.basePrice, newPriceListId);
                form.setValue(`items.${index}.unitPrice` as any, bluredPrice);
            }
        });
    };

    // Kuruş hassasiyeti için dışarıdan import edildi: math.ts
    const calculateTotals = () => {
        return calculateDocumentTotals({
            items: watchedItems || [],
            generalDiscount: showGeneralDiscount ? (form.watch("generalDiscount") || 0) : 0,
            generalDiscountType: (form.watch("generalDiscountType") as "PERCENT" | "AMOUNT") || "PERCENT",
            withholdingRate: showWithholding ? (withholdingRate || 0) : 0,
            tevkifatRate: form.watch("tevkifatRate") || 0,
        });
    };

    // Currency symbol helper
    const getCurrencySymbol = (currencyCode: string) => {
        const symbols: Record<string, string> = {
            'TRY': '₺',
            'USD': '$',
            'EUR': '€',
            'GBP': '£'
        };
        return symbols[currencyCode] || '₺';
    };

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Hard double-submit guard — prevents race condition from rapid clicks
        if (isSubmitting) return;

        // Customer validation
        if (!contactId) {
            toast.error("Lütfen bir müşteri seçin");
            return;
        }

        if (watchedItems.some(item => !item.productId && !item.isNewProduct)) {
            toast.error("Lütfen tüm kalemlerde ürün seçin veya ürün adı girin");
            return;
        }
        if (watchedItems.some(item => item.isNewProduct && !item.productName?.trim())) {
            toast.error("Yeni ürün için ürün adı boş olamaz");
            return;
        }

        if (watchedItems.some(item => item.quantity === "" || item.quantity === 0 || Number(item.quantity) <= 0)) {
            toast.error("Miktar alanı boş bırakılamaz", {
                description: "Tüm kalem satırlarında geçerli bir miktar girilmelidir.",
                position: "top-right",
            });
            return;
        }

        // validUntil guard — prevent Invalid Date on first render before useEffect fires
        if (!validUntil) {
            toast.error("Geçerlilik tarihi girilmelidir");
            return;
        }

        setIsSubmitting(true);

        const totals = calculateTotals();
        const formValues = form.getValues();

        const payload = {
            offerNumber,
            title: formValues.title?.trim() || undefined,
            contactId,
            priceListId: priceListId === "default" ? undefined : priceListId,
            currency,
            paymentTerms,
            // Timezone safe dates: lock hour to noon UTC so local GMT+3/GMT-8 offsets never tip it to a different calendar day
            date: new Date(format(new Date(), "yyyy-MM-dd") + "T12:00:00.000Z"),
            validUntil: new Date(format(new Date(validUntil), "yyyy-MM-dd") + "T12:00:00.000Z"),
            dueDate: paymentTerms === "custom" && customDueDate ? new Date(format(new Date(customDueDate), "yyyy-MM-dd") + "T12:00:00.000Z") : undefined,
            notes: formValues.notes || undefined,
            items: watchedItems.map(item => ({
                productId: item.productId,
                productName: item.productName,
                isNewProduct: item.isNewProduct ?? false,
                unit: item.unit ?? "Adet",
                quantity: Number(item.quantity) || 0,
                unitPrice: Number(item.unitPrice) || 0,
                taxRate: Number(item.taxRate) || 0,
                // İskontolar (satır bazlı)
                discount1: Number(item.discount1) || 0,
                discount1Type: item.discount1Type || "PERCENT",
                discount2: Number(item.discount2) || 0,
                discount2Type: item.discount2Type || "PERCENT",
                discount3: Number(item.discount3) || 0,
                discount3Type: item.discount3Type || "PERCENT",
                // ÖTV ve ÖİV
                otv: Number(item.otv) || 0,
                otvType: item.otvType || "PERCENT",
                oiv: Number(item.oiv) || 0,
                oivType: item.oivType || "PERCENT",
                // Açıklama
                description: item.description || undefined,
            })),
            subTotal: totals.subTotal,
            taxTotal: totals.taxTotal,
            grandTotal: totals.grandTotal,
            discountTotal: totals.discountTotal,
            withholdingAmount: totals.withholdingAmount,
            withholdingRate: withholdingRate === "" ? 0 : withholdingRate,
            tevkifatRate: parseInt(formValues.tevkifatRate?.toString() || "0", 10),
            tevkifatAmount: totals.tevkifatAmount,
            generalDiscount: showGeneralDiscount ? (parseFloat(formValues.generalDiscount?.toString() || "0")) : 0,
            generalDiscountType: formValues.generalDiscountType || "PERCENT",
        };

        try {
            const result = await createOffer(payload);

            if ("error" in result) {
                // Server action returned a controlled error object
                const errMsg = typeof result.error === "string"
                    ? result.error
                    : JSON.stringify(result.error);

                console.error("🔴 SERVER ACTION ERROR:", result.error);

                toast.error("Kayıt Başarısız!", {
                    description: `Sunucu hatası: ${errMsg}`,
                    duration: 8000,
                    position: "top-right",
                });
            } else {
                toast.success("Teklif başarıyla oluşturuldu!");
                router.push("/offers");
            }
        } catch (err: unknown) {
            // Unexpected JS / network exception
            console.error("🔴 UNEXPECTED SUBMIT ERROR:", err);

            let errMsg = "Bilinmeyen bir hata oluştu.";
            if (err instanceof Error) {
                errMsg = err.message;
                console.error("🔴 STACK:", err.stack);
            } else if (typeof err === "string") {
                errMsg = err;
            }

            toast.error("Beklenmeyen Hata!", {
                description: `Hata: ${errMsg}`,
                duration: 8000,
                position: "top-right",
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const totals = calculateTotals();



    return (
        <Form {...form}>
            <form onSubmit={onSubmit} className="w-full relative">

                {/* --- LAYOUT WRAPPER (İzole Stil Katmanı) --- */}
                <div className="w-full max-w-[1920px] mx-auto space-y-6">

                    {/* --- HEADER --- */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="space-y-1">
                            <h2 className="text-3xl font-bold tracking-tight">Yeni Teklif</h2>
                            <p className="text-muted-foreground text-sm">
                                Müşteriniz için yeni bir satış teklifi hazırlayın.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <AnimatedButton
                                variant="red-glass"
                                label="İptal"
                                icon={X}
                                type="button"
                                onClick={() => router.back()}
                                disabled={isSubmitting}
                            />

                            <AnimatedButton
                                type="submit"
                                variant="emerald-glass"
                                label={isSubmitting ? "Kaydediliyor..." : "Teklifi Kaydet"}
                                icon={Save}
                                disabled={isSubmitting || fields.length === 0}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
                        {/* --- LEFT COLUMN: FORM INPUTS (75%) --- */}
                        <div className="lg:col-span-9 space-y-8">
                            {/* --- MASTER INFO CARD --- */}
                            <Card className="border shadow-sm">
                                <CardHeader className="border-b bg-muted/30 pb-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <User className="w-5 h-5 text-primary" />
                                            <CardTitle className="text-lg font-semibold">Müşteri ve Teklif Bilgileri</CardTitle>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-8 space-y-8">

                                    {/* 1. SATIR: TEKLİF BAŞLIĞI ve TEKLİF NO (2 Kolon) */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="md:col-span-2 space-y-2">
                                            <Label htmlFor="title" className="flex items-center gap-2">
                                                <Pencil className="w-4 h-4 text-muted-foreground" />
                                                Teklif Başlığı / Açıklama
                                            </Label>
                                            <Input id="title" {...form.register("title")} placeholder="Örn: Ofis Tadilat Projesi" className="h-11" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="offerNumber" className="flex items-center gap-2">
                                                <FileSignature className="w-4 h-4 text-muted-foreground" />
                                                Teklif No
                                            </Label>
                                            <Input
                                                id="offerNumber"
                                                value={offerNumber}
                                                disabled
                                                readOnly
                                                className="h-11 bg-muted/50 text-muted-foreground font-mono opacity-100"
                                            />
                                        </div>
                                    </div>

                                    {/* 2. SATIR: MÜŞTERİ SEÇİMİ (Tam Genişlik) */}
                                    <div className="w-full">
                                        <div className="flex flex-col gap-2">
                                            <Label className="flex items-center gap-2 text-sm font-semibold text-foreground">
                                                <User className="w-4 h-4 text-muted-foreground" />
                                                Müşteri
                                            </Label>
                                            <div className="relative">
                                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none z-10" />
                                                <Input
                                                    value={contactId ? contacts.find((c) => c.id === contactId)?.name ?? customerQuery : customerQuery}
                                                    onChange={(e) => {
                                                        setCustomerQuery(e.target.value);
                                                        setContactId("");
                                                        setOpenCustomer(true);
                                                    }}
                                                    onFocus={() => setOpenCustomer(true)}
                                                    onBlur={() => setTimeout(() => setOpenCustomer(false), 200)}
                                                    placeholder="Müşteri veya vergi no ara..."
                                                    className={cn("w-full pl-10 h-11 text-base", !contactId && "text-muted-foreground")}
                                                    autoComplete="off"
                                                />
                                                {openCustomer && customerQuery.length > 0 && (
                                                    <div className="absolute top-full left-0 w-full mt-1 bg-popover text-popover-foreground rounded-md border shadow-md z-[100] max-h-[320px] overflow-y-auto">
                                                        <Command shouldFilter={false}>
                                                            <CommandList>
                                                                <CommandGroup>
                                                                    {contacts.filter(c => {
                                                                        const q = customerQuery.toLocaleLowerCase('tr-TR');
                                                                        return c.name.toLocaleLowerCase('tr-TR').includes(q) || c.taxNumber?.includes(customerQuery);
                                                                    }).slice(0, 10).map((contact) => (
                                                                        <CommandItem
                                                                            key={contact.id}
                                                                            value={contact.name}
                                                                            className="flex items-center justify-between py-2 cursor-pointer"
                                                                            onSelect={() => {
                                                                                setContactId(contact.id);
                                                                                setCustomerQuery(contact.name);
                                                                                setOpenCustomer(false);
                                                                            }}
                                                                        >
                                                                            <div className="flex flex-col gap-0.5">
                                                                                <div className="flex items-center gap-2">
                                                                                    <User className="h-4 w-4 text-muted-foreground" />
                                                                                    <span className="font-medium">{contact.name}</span>
                                                                                    {contact.id === contactId && <Check className="h-3 w-3 text-primary ml-1" />}
                                                                                </div>
                                                                                {contact.email && <span className="text-xs text-muted-foreground pl-6">{contact.email}</span>}
                                                                            </div>
                                                                            <div className="flex flex-col items-end gap-0.5 text-xs text-muted-foreground">
                                                                                {contact.taxNumber && <span className="bg-muted px-1.5 py-0.5 rounded-sm font-mono">VKN: {contact.taxNumber}</span>}
                                                                                {contact.city && <span>{contact.city}{contact.district ? ` / ${contact.district}` : ""}</span>}
                                                                            </div>
                                                                        </CommandItem>
                                                                    ))}
                                                                </CommandGroup>

                                                                {/* ✚ Yeni Müşteri Hızlı Kayıt butonu */}
                                                                <CommandGroup>
                                                                    <CommandItem
                                                                        value="__quick_create__"
                                                                        className="flex items-center gap-2 py-2.5 cursor-pointer text-primary font-medium border-t"
                                                                        onSelect={() => {
                                                                            setQuickCreateInitialName(customerQuery);
                                                                            setOpenCustomer(false);
                                                                            setQuickCreateOpen(true);
                                                                        }}
                                                                    >
                                                                        <UserPlus className="h-4 w-4" />
                                                                        `{customerQuery}` isimli yeni müşteri oluştur
                                                                    </CommandItem>
                                                                </CommandGroup>
                                                            </CommandList>
                                                        </Command>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Hızlı Cari Oluştur Modalı */}
                                        <ContactQuickCreateDialog
                                            isOpen={quickCreateOpen}
                                            onClose={() => setQuickCreateOpen(false)}
                                            initialName={quickCreateInitialName}
                                            contactType="CUSTOMER"
                                            onSuccess={(newContact: QuickContact) => {
                                                setCustomerQuery(newContact.name);
                                                setContactId(newContact.id);
                                                setQuickCreateOpen(false);
                                            }}
                                        />
                                    </div>

                                    {/* 3. SATIR: Finansal Detaylar (5 Sütun) */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-end">
                                        <div className="flex flex-col justify-end gap-2">
                                            <Label htmlFor="date" className="flex items-center gap-2">
                                                <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                                                Düzenleme Tarihi
                                            </Label>
                                            <DatePickerWheel className="h-10" value={new Date()} onChange={() => { }} />
                                        </div>
                                        <div className="flex flex-col justify-end gap-2">
                                            <Label htmlFor="validUntil" className="flex items-center gap-2">
                                                <Hourglass className="w-4 h-4 text-muted-foreground" />
                                                Geçerlilik Tarihi
                                            </Label>
                                            <DatePickerWheel
                                                className="h-10"
                                                value={validUntil ? new Date(validUntil) : undefined}
                                                onChange={(date) => {
                                                    if (date) {
                                                        setValidUntil(date.toISOString().split('T')[0]);
                                                    }
                                                }}
                                            />
                                        </div>
                                        <div className="flex flex-col justify-end gap-2">
                                            <Label htmlFor="priceList" className="flex items-center gap-2">
                                                <Tags className="w-4 h-4 text-muted-foreground" />
                                                Fiyat Listesi
                                            </Label>
                                            <PriceListPanel
                                                priceLists={localPriceLists}
                                                selectedPriceListId={priceListId}
                                                onPriceListChange={handlePriceListChange}
                                                onPriceListCreated={(newList: any) =>
                                                    setLocalPriceLists((prev: any[]) => [...prev, newList])
                                                }
                                            />
                                        </div>
                                        <div className="flex flex-col justify-end gap-2">
                                            <Label htmlFor="currency" className="flex items-center gap-2">
                                                <Coins className="w-4 h-4 text-muted-foreground" />
                                                Para Birimi
                                            </Label>
                                            <Select value={currency || "TRY"} defaultValue="TRY" onValueChange={setCurrency}>
                                                <SelectTrigger className="h-10"><SelectValue placeholder="₺ - Türk Lirası" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="TRY">₺ - Türk Lirası</SelectItem>
                                                    <SelectItem value="USD">$ - Dolar</SelectItem>
                                                    <SelectItem value="EUR">€ - Euro</SelectItem>
                                                    <SelectItem value="GBP">£ - Sterlin</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="flex flex-col justify-end gap-2">
                                            <Label htmlFor="paymentTerms" className="flex items-center gap-2">
                                                <CalendarClock className="w-4 h-4 text-muted-foreground" />
                                                Vade Tarihi
                                            </Label>

                                            {paymentTerms === "custom" ? (
                                                <div className="flex items-center gap-2 animate-in fade-in zoom-in-95">
                                                    <div className="flex-1">
                                                        <DatePickerWheel
                                                            className="h-10 bg-background w-full"
                                                            value={customDueDate}
                                                            onChange={(date) => { if (date) setCustomDueDate(date); }}
                                                            placeholder="Tarih seçin"
                                                        />
                                                    </div>
                                                    <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0 text-muted-foreground hover:text-destructive border border-input" onClick={() => { setPaymentTerms("0"); setCustomDueDate(undefined); }}>
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                <Select value={paymentTerms} onValueChange={setPaymentTerms}>
                                                    <SelectTrigger className="h-10"><SelectValue placeholder="Vade Seçiniz" /></SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="uncertain">Vade Tarihi Belirsiz</SelectItem>
                                                        <SelectItem value="0">Peşin (Aynı Gün)</SelectItem>
                                                        <SelectItem value="7">7 Gün Vadeli</SelectItem>
                                                        <SelectItem value="15">15 Gün Vadeli</SelectItem>
                                                        <SelectItem value="30">30 Gün Vadeli</SelectItem>
                                                        <SelectItem value="45">45 Gün Vadeli</SelectItem>
                                                        <SelectItem value="60">60 Gün Vadeli</SelectItem>
                                                        <SelectItem value="custom">Özel Tarih Belirle</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* --- ITEMS CARD (Kalemler) --- */}
                            <Card className="border shadow-sm">
                                <CardHeader className="border-b bg-muted/30 pb-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Package className="w-5 h-5 text-primary" />
                                            <CardTitle className="text-lg font-semibold">Teklif Kalemleri</CardTitle>
                                        </div>
                                        {priceListId && priceListId !== "default" && (() => {
                                            const pl = localPriceLists.find((p: any) => p.id === priceListId);
                                            if (!pl || !pl.adjustmentRate) return null;
                                            const diffText = pl.type === "DYNAMIC" ? `%${pl.adjustmentRate}` : `${pl.adjustmentRate} ₺`;
                                            return (
                                                <div className="flex items-center gap-1.5 p-1.5 px-3 rounded-md border-2 border-dashed border-emerald-400/50 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 text-xs shadow-sm">
                                                    <Info className="w-4 h-4" />
                                                    <span><span className="font-semibold">{pl.name} fiyat Listesi</span> Aktif : Kayıtlı ürünlere ve yeni eklenecek ürünlere <span className="font-semibold">{diffText}</span> artış uygulanacak.</span>
                                                </div>
                                            );
                                        })()}
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="">
                                        <div className="min-w-[800px]">

                                            {/* Header */}
                                            {((_hasDisc1: boolean, _hasDisc2: boolean, _hasDisc3: boolean, _pcw: number) => (
                                                <div style={{ gridTemplateColumns: `${_pcw}% 7% 7% 14%${_hasDisc1 ? ' 7%' : ''}${_hasDisc2 ? ' 7%' : ''}${_hasDisc3 ? ' 7%' : ''} 7% 14% 9%` }} className="grid gap-1 items-center px-6 py-3 bg-muted/20 text-xs font-medium text-muted-foreground border-b border-border/50 transition-all duration-300">
                                                    <div className="text-left font-semibold">Ürün / Hizmet</div>
                                                    <div className="text-center font-semibold">Miktar</div>
                                                    <div className="text-center font-semibold">Birim</div>
                                                    <div className="text-center font-semibold">Birim Fiyat</div>
                                                    {_hasDisc1 && <div className="text-center font-semibold text-blue-500/80">1. İskonto</div>}
                                                    {_hasDisc2 && <div className="text-center font-semibold text-blue-500/80">2. İskonto</div>}
                                                    {_hasDisc3 && <div className="text-center font-semibold text-blue-500/80">3. İskonto</div>}
                                                    <div className="text-center font-semibold">KDV (%)</div>
                                                    <div className="text-right font-semibold">Toplam</div>
                                                    <div></div>
                                                </div>
                                            ))(
                                                watchedItems.some(it => parseFloat((it.discount1 ?? 0).toString()) > 0),
                                                watchedItems.some(it => parseFloat((it.discount2 ?? 0).toString()) > 0),
                                                watchedItems.some(it => parseFloat((it.discount3 ?? 0).toString()) > 0),
                                                42 - (watchedItems.some(it => parseFloat((it.discount1 ?? 0).toString()) > 0) ? 7 : 0) - (watchedItems.some(it => parseFloat((it.discount2 ?? 0).toString()) > 0) ? 7 : 0) - (watchedItems.some(it => parseFloat((it.discount3 ?? 0).toString()) > 0) ? 7 : 0)
                                            )}
                                            {/* Rows */}
                                            <div className="divide-y divide-border/20">
                                                {(() => {
                                                    // Hoisted above map to avoid O(n²) — each flag computed once for all rows
                                                    const hasDisc1 = watchedItems.some(it => parseFloat((it.discount1 ?? 0).toString()) > 0);
                                                    const hasDisc2 = watchedItems.some(it => parseFloat((it.discount2 ?? 0).toString()) > 0);
                                                    const hasDisc3 = watchedItems.some(it => parseFloat((it.discount3 ?? 0).toString()) > 0);
                                                    let productColWidth = 42;
                                                    if (hasDisc1) productColWidth -= 7;
                                                    if (hasDisc2) productColWidth -= 7;
                                                    if (hasDisc3) productColWidth -= 7;
                                                    return fields.map((field, index) => {
                                                        const item = watchedItems[index] || {};
                                                        // Satır Bazlı Hesaplama Yardımcı Fonksiyonu
                                                        const qty = parseFloat(item.quantity?.toString() || "0") || 0;
                                                        const price = parseFloat(item.unitPrice?.toString() || "0") || 0;
                                                        const taxRate = parseFloat(item.taxRate?.toString() || "0") || 0;

                                                        // 1. Brüt Tutar
                                                        let baseAmount = qty * price;
                                                        let currentAmount = baseAmount;

                                                        // 2. İskonto 1 (Kalandan Düşer)
                                                        const disc1 = parseFloat(item.discount1?.toString() || "0") || 0;
                                                        const type1 = item.discount1Type || "PERCENT";
                                                        if (disc1 > 0) {
                                                            const deduction1 = type1 === "AMOUNT" ? disc1 : currentAmount * (disc1 / 100);
                                                            currentAmount = Math.max(0, currentAmount - deduction1);
                                                        }

                                                        // 3. İskonto 2 (Kalandan Düşer)
                                                        const disc2 = parseFloat(item.discount2?.toString() || "0") || 0;
                                                        const type2 = item.discount2Type || "PERCENT";
                                                        if (disc2 > 0) {
                                                            const deduction2 = type2 === "AMOUNT" ? disc2 : currentAmount * (disc2 / 100);
                                                            currentAmount = Math.max(0, currentAmount - deduction2);
                                                        }

                                                        // 4. İskonto 3 (Kalandan Düşer)
                                                        const disc3 = parseFloat(item.discount3?.toString() || "0") || 0;
                                                        const type3 = item.discount3Type || "PERCENT";
                                                        if (disc3 > 0) {
                                                            const deduction3 = type3 === "AMOUNT" ? disc3 : currentAmount * (disc3 / 100);
                                                            currentAmount = Math.max(0, currentAmount - deduction3);
                                                        }

                                                        // Net Satır Tutarı (KDV Hariç)
                                                        const netLineTotal = currentAmount;

                                                        // 5. KDV ve Stopaj
                                                        const withholdingRate = parseFloat(item.withholdingRate?.toString() || "0") || 0;
                                                        const lineTotalWithTax = netLineTotal * (1 + taxRate / 100);
                                                        const lineTotal = lineTotalWithTax * (1 - withholdingRate / 100);

                                                        return (
                                                            <div key={field.id} className="px-6 py-3 hover:bg-muted/10 transition-colors group">
                                                                {/* Main Row */}
                                                                <div style={{ gridTemplateColumns: `${productColWidth}% 7% 7% 14%${hasDisc1 ? ' 7%' : ''}${hasDisc2 ? ' 7%' : ''}${hasDisc3 ? ' 7%' : ''} 7% 14% 9%` }} className="grid gap-1 items-start transition-all duration-300">
                                                                    {/* Product Search */}
                                                                    <div>
                                                                        <div className="relative">
                                                                            {/* Search icon — always pinned left, never shifts */}
                                                                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none z-10" />

                                                                            <Input
                                                                                value={item.productName || ""}
                                                                                className={`w-full pl-9 h-9 text-sm shadow-none focus-visible:ring-1 border-input ${item.isNewProduct ? "pr-24" : ""}`}
                                                                                placeholder="Ürün veya hizmet ara..."
                                                                                autoComplete="off"
                                                                                onChange={(e) => {
                                                                                    const newVal = e.target.value;
                                                                                    // onChange: just update the display text and open dropdown.
                                                                                    // isNewProduct evaluation is deferred to onBlur so we don't
                                                                                    // flash the badge on every keystroke.
                                                                                    form.setValue(`items.${index}.productName` as any, newVal);
                                                                                    if (newVal.trim() === "") {
                                                                                        form.setValue(`items.${index}.productId` as any, "");
                                                                                        form.setValue(`items.${index}.isNewProduct` as any, false);
                                                                                        setOpenComboboxIndex(null);
                                                                                    } else {
                                                                                        setOpenComboboxIndex(index);
                                                                                    }
                                                                                }}
                                                                                onFocus={(e) => { if (e.target.value.length > 0) setOpenComboboxIndex(index); }}
                                                                                onBlur={() => {
                                                                                    // Delay so CommandItem onSelect can fire first
                                                                                    setTimeout(() => {
                                                                                        setOpenComboboxIndex(null);
                                                                                        const currentName = (form.getValues(`items.${index}.productName` as any) as string) || "";
                                                                                        if (currentName.trim() === "") return;
                                                                                        // Only flag as new if there is no exact match in the products list
                                                                                        const match = products.find(
                                                                                            (p) => p.name.toLowerCase() === currentName.toLowerCase()
                                                                                        );
                                                                                        if (match) {
                                                                                            form.setValue(`items.${index}.productId` as any, match.id);
                                                                                            form.setValue(`items.${index}.isNewProduct` as any, false);
                                                                                        } else {
                                                                                            form.setValue(`items.${index}.productId` as any, "");
                                                                                            form.setValue(`items.${index}.isNewProduct` as any, true);
                                                                                        }
                                                                                    }, 200);
                                                                                }}
                                                                            />

                                                                            {/* Yeni Ürün Badge — pinned right inside the input wrapper */}
                                                                            {item.isNewProduct && (
                                                                                <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                                                                                    <Badge
                                                                                        variant="secondary"
                                                                                        className="bg-green-100 hover:bg-green-100 text-green-700 border border-green-200 rounded-full px-2.5 py-0.5 text-[10px] font-medium whitespace-nowrap"
                                                                                    >
                                                                                        Yeni ürün
                                                                                    </Badge>
                                                                                </div>
                                                                            )}

                                                                            {/* Dropdown suggestions */}
                                                                            {openComboboxIndex === index && (item.productName?.length ?? 0) > 0 && (
                                                                                <div className="absolute top-full left-0 w-full mt-1 bg-popover text-popover-foreground rounded-md border shadow-md z-[100] max-h-[300px] overflow-y-auto">
                                                                                    <Command shouldFilter={false}>
                                                                                        <CommandList>
                                                                                            <CommandEmpty className="py-2 text-center text-xs text-muted-foreground">Listede bulunamadı.</CommandEmpty>
                                                                                            <CommandGroup>
                                                                                                {products.filter(product => {
                                                                                                    const searchTerm = item.productName || "";
                                                                                                    if (!searchTerm) return true;
                                                                                                    const searchLower = searchTerm.toLocaleLowerCase('tr-TR');
                                                                                                    const productNameLower = product.name.toLocaleLowerCase('tr-TR');
                                                                                                    return productNameLower.includes(searchLower);
                                                                                                }).map((product) => (
                                                                                                    <CommandItem
                                                                                                        key={product.id}
                                                                                                        value={product.name}
                                                                                                        className="text-sm cursor-pointer"
                                                                                                        onSelect={() => {
                                                                                                            const calculatedPrice = calculatePrice(product.id, priceListId);
                                                                                                            form.setValue(`items.${index}.productId` as any, product.id);
                                                                                                            form.setValue(`items.${index}.productName` as any, product.name);
                                                                                                            form.setValue(`items.${index}.isNewProduct` as any, false);
                                                                                                            form.setValue(`items.${index}.unitPrice` as any, calculatedPrice);
                                                                                                            form.setValue(`items.${index}.taxRate` as any, Number(product.taxRate || 20));
                                                                                                            setOpenComboboxIndex(null);
                                                                                                        }}
                                                                                                    >
                                                                                                        <div className="flex flex-col gap-0.5">
                                                                                                            <span className="font-medium">{product.name}</span>
                                                                                                            <div className="flex gap-2 text-[10px] text-muted-foreground">
                                                                                                                <span>KDV: %{Number(product.taxRate || 20)}</span>
                                                                                                                <span>•</span>
                                                                                                                <span>{Number(product.sellingPrice).toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
                                                                                                            </div>
                                                                                                        </div>
                                                                                                    </CommandItem>
                                                                                                ))}
                                                                                            </CommandGroup>
                                                                                        </CommandList>
                                                                                    </Command>
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                    {/* Quantity */}
                                                                    <div><Input type="number" min="0" step="any" className="h-9 text-center shadow-none focus-visible:ring-1 text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" value={item.quantity ?? ""} onChange={(e) => updateItem(index, "quantity", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} /></div>

                                                                    {/* Unit */}
                                                                    <div>
                                                                        <Select value={item.unit || "Adet"} onValueChange={(value) => updateItem(index, "unit", value)}>
                                                                            <SelectTrigger className="h-9 shadow-none focus:ring-1 text-sm">
                                                                                <SelectValue placeholder="Birim" />
                                                                            </SelectTrigger>
                                                                            <SelectContent>
                                                                                <SelectItem value="Adet">Adet</SelectItem>
                                                                                <SelectItem value="Kg">Kg</SelectItem>
                                                                                <SelectItem value="Mt">Mt</SelectItem>
                                                                                <SelectItem value="Lt">Lt</SelectItem>
                                                                                <SelectItem value="Koli">Koli</SelectItem>
                                                                                <SelectItem value="Saat">Saat</SelectItem>
                                                                                <SelectItem value="Gün">Gün</SelectItem>
                                                                            </SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                    {/* Unit Price */}
                                                                    <div>
                                                                        <UnitPriceInput item={item} index={index} updateItem={updateItem} handleUnitPriceBlur={handleUnitPriceBlur} priceListId={priceListId} />
                                                                    </div>
                                                                    {/* Dynamic Discount Display Cells */}
                                                                    {hasDisc1 && (
                                                                        <div>
                                                                            <Input
                                                                                readOnly
                                                                                className="h-9 text-center px-1 text-sm bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 cursor-default shadow-none focus-visible:ring-0"
                                                                                value={
                                                                                    parseFloat((item.discount1 ?? 0).toString()) > 0
                                                                                        ? (item.discount1Type === "AMOUNT" ? `${item.discount1} ₺` : `%${item.discount1}`)
                                                                                        : "-"
                                                                                }
                                                                            />
                                                                        </div>
                                                                    )}
                                                                    {hasDisc2 && (
                                                                        <div>
                                                                            <Input
                                                                                readOnly
                                                                                className="h-9 text-center px-1 text-sm bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 cursor-default shadow-none focus-visible:ring-0"
                                                                                value={
                                                                                    parseFloat((item.discount2 ?? 0).toString()) > 0
                                                                                        ? (item.discount2Type === "AMOUNT" ? `${item.discount2} ₺` : `%${item.discount2}`)
                                                                                        : "-"
                                                                                }
                                                                            />
                                                                        </div>
                                                                    )}
                                                                    {hasDisc3 && (
                                                                        <div>
                                                                            <Input
                                                                                readOnly
                                                                                className="h-9 text-center px-1 text-sm bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800 cursor-default shadow-none focus-visible:ring-0"
                                                                                value={
                                                                                    parseFloat((item.discount3 ?? 0).toString()) > 0
                                                                                        ? (item.discount3Type === "AMOUNT" ? `${item.discount3} ₺` : `%${item.discount3}`)
                                                                                        : "-"
                                                                                }
                                                                            />
                                                                        </div>
                                                                    )}
                                                                    {/* Tax Rate */}
                                                                    <div>
                                                                        <Select value={(item.taxRate ?? 0).toString()} onValueChange={(value) => updateItem(index, "taxRate", Number(value))}>
                                                                            <SelectTrigger className="h-9 shadow-none focus:ring-1 text-muted-foreground text-sm"><SelectValue /></SelectTrigger>
                                                                            <SelectContent><SelectItem value="0">%0</SelectItem><SelectItem value="1">%1</SelectItem><SelectItem value="8">%8</SelectItem><SelectItem value="10">%10</SelectItem><SelectItem value="20">%20</SelectItem></SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                    {/* Total */}
                                                                    <div>
                                                                        <Input
                                                                            readOnly
                                                                            value={lineTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                                                            className="h-9 text-right bg-muted/50 font-semibold text-sm cursor-default focus-visible:ring-0 shadow-none border-input tabular-nums"
                                                                        />
                                                                    </div>
                                                                    {/* Action Buttons */}
                                                                    <div className="flex items-center justify-center gap-1">
                                                                        {/* COMMAND CENTER DROPDOWN */}
                                                                        <DropdownMenu>
                                                                            <DropdownMenuTrigger asChild>
                                                                                <Button
                                                                                    type="button"
                                                                                    variant="outline"
                                                                                    size="icon"
                                                                                    className="h-8 w-8 shadow-sm transition-all text-foreground"
                                                                                >
                                                                                    <Plus className="h-4 w-4" />
                                                                                </Button>
                                                                            </DropdownMenuTrigger>
                                                                            <DropdownMenuContent align="end" className="w-44">
                                                                                <DropdownMenuLabel className="text-xs text-muted-foreground">Satıra Ekle</DropdownMenuLabel>
                                                                                <DropdownMenuSeparator />
                                                                                <DropdownMenuItem
                                                                                    onClick={() => updateItem(index, "showDescription", true)}
                                                                                    disabled={item.showDescription}
                                                                                >
                                                                                    Açıklama Ekle
                                                                                </DropdownMenuItem>
                                                                                <DropdownMenuItem
                                                                                    onClick={() => setActiveRowIndex(index)}
                                                                                >
                                                                                    İskonto Ekle
                                                                                </DropdownMenuItem>
                                                                                <DropdownMenuItem
                                                                                    onClick={() => updateItem(index, "showOtv", true)}
                                                                                    disabled={item.showOtv}
                                                                                >
                                                                                    ÖTV Ekle
                                                                                </DropdownMenuItem>
                                                                                <DropdownMenuItem
                                                                                    onClick={() => updateItem(index, "showOiv", true)}
                                                                                    disabled={item.showOiv}
                                                                                >
                                                                                    ÖİV Ekle
                                                                                </DropdownMenuItem>
                                                                            </DropdownMenuContent>
                                                                        </DropdownMenu>

                                                                        {/* SİLME BUTONU */}
                                                                        <Button type="button" variant="outline" size="icon" className="h-8 w-8 p-0 shadow-sm transition-all text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => removeItem(index)} disabled={fields.length === 1}>
                                                                            <Trash2 className="size-4" />
                                                                        </Button>
                                                                    </div>
                                                                </div>

                                                                {/* ALT SATIR: Açıklama / ÖTV / ÖİV */}
                                                                {(item.showDescription || item.showOtv || item.showOiv) && (
                                                                    <div
                                                                        style={{ paddingRight: `calc(9% - ${21 + ([hasDisc1, hasDisc2, hasDisc3].filter(Boolean).length * 4)}px)` }}
                                                                        className={`flex w-full items-center justify-between gap-4 mt-1 py-2 pl-3 bg-muted/10 rounded-md transition-all duration-300 ${item.showDescription ? "border-l-2 border-primary/50" : ""}`}
                                                                    >

                                                                        {/* SOL: AÇIKLAMA — items-center ile X butonu hizalı */}
                                                                        <div className="flex-1 max-w-[50%] flex gap-2 items-center">
                                                                            {item.showDescription && (
                                                                                <>
                                                                                    <Input
                                                                                        value={item.description ?? ""}
                                                                                        onChange={(e) => updateItem(index, "description", e.target.value)}
                                                                                        placeholder="Ürün/hizmet hakkında açıklama..."
                                                                                        className="h-8 text-xs w-full focus-visible:ring-1 shadow-sm"
                                                                                    />
                                                                                    <Button
                                                                                        type="button"
                                                                                        variant="ghost"
                                                                                        size="icon"
                                                                                        className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-muted hover:text-destructive"
                                                                                        onClick={() => updateItem(index, "showDescription", false)}
                                                                                    >
                                                                                        <X className="h-4 w-4" />
                                                                                    </Button>
                                                                                </>
                                                                            )}
                                                                        </div>

                                                                        {/* SAĞ: ÖTV & ÖİV — Invisible spacer ile Toplam hizası */}
                                                                        <div className="flex items-center gap-4 ml-auto h-8 shrink-0">
                                                                            {item.showOtv && (
                                                                                <div className="flex items-center gap-2 h-full">
                                                                                    <Label className="text-xs text-muted-foreground font-medium mb-0 leading-none shrink-0">ÖTV</Label>
                                                                                    <div className="flex rounded-md shadow-sm w-[110px] h-8 items-center">
                                                                                        <Input
                                                                                            type="number"
                                                                                            min="0"
                                                                                            value={item.otv ?? ""}
                                                                                            onChange={(e) => updateItem(index, "otv", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))}
                                                                                            className="h-8 rounded-r-none border-r-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-2 text-right text-sm"
                                                                                            placeholder="0"
                                                                                        />
                                                                                        <Select
                                                                                            value={item.otvType || "PERCENT"}
                                                                                            onValueChange={(val) => updateItem(index, "otvType", val)}
                                                                                        >
                                                                                            <SelectTrigger className="h-8 w-11 rounded-l-none border-l border-input bg-muted/30 px-1 focus:ring-0 focus:ring-offset-0 text-xs shrink-0">
                                                                                                <SelectValue />
                                                                                            </SelectTrigger>
                                                                                            <SelectContent>
                                                                                                <SelectItem value="PERCENT">%</SelectItem>
                                                                                                <SelectItem value="AMOUNT">₺</SelectItem>
                                                                                            </SelectContent>
                                                                                        </Select>
                                                                                    </div>
                                                                                    <Button
                                                                                        type="button"
                                                                                        variant="ghost"
                                                                                        size="icon"
                                                                                        className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-muted hover:text-destructive"
                                                                                        onClick={() => { updateItem(index, "showOtv", false); updateItem(index, "otv", ""); }}
                                                                                    >
                                                                                        <X className="h-4 w-4" />
                                                                                    </Button>
                                                                                </div>
                                                                            )}
                                                                            {item.showOiv && (
                                                                                <div className="flex items-center gap-2 h-full">
                                                                                    <Label className="text-xs text-muted-foreground font-medium mb-0 leading-none shrink-0">ÖİV</Label>
                                                                                    <div className="flex rounded-md shadow-sm w-[110px] h-8 items-center">
                                                                                        <Input
                                                                                            type="number"
                                                                                            min="0"
                                                                                            value={item.oiv ?? ""}
                                                                                            onChange={(e) => updateItem(index, "oiv", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))}
                                                                                            className="h-8 rounded-r-none border-r-0 focus-visible:ring-0 focus-visible:ring-offset-0 px-2 text-right text-sm"
                                                                                            placeholder="0"
                                                                                        />
                                                                                        <Select
                                                                                            value={item.oivType || "PERCENT"}
                                                                                            onValueChange={(val) => updateItem(index, "oivType", val)}
                                                                                        >
                                                                                            <SelectTrigger className="h-8 w-11 rounded-l-none border-l border-input bg-muted/30 px-1 focus:ring-0 focus:ring-offset-0 text-xs shrink-0">
                                                                                                <SelectValue />
                                                                                            </SelectTrigger>
                                                                                            <SelectContent>
                                                                                                <SelectItem value="PERCENT">%</SelectItem>
                                                                                                <SelectItem value="AMOUNT">₺</SelectItem>
                                                                                            </SelectContent>
                                                                                        </Select>
                                                                                    </div>
                                                                                    <Button
                                                                                        type="button"
                                                                                        variant="ghost"
                                                                                        size="icon"
                                                                                        className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-muted hover:text-destructive"
                                                                                        onClick={() => { updateItem(index, "showOiv", false); updateItem(index, "oiv", ""); }}
                                                                                    >
                                                                                        <X className="h-4 w-4" />
                                                                                    </Button>
                                                                                </div>
                                                                            )}
                                                                        </div>

                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })
                                                })()}

                                                <div className="p-4 border-t bg-muted/5">
                                                    <Button type="button" variant="ghost" className="text-muted-foreground hover:text-primary" onClick={addItem}>
                                                        <Plus className="w-4 h-4 mr-2" /> Yeni Satır Ekle
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                        {/* SATIR İSKONTO / STOPAJ MODALI */}
                                        <Dialog open={activeRowIndex !== null} onOpenChange={(open) => !open && closeDiscountDialog()}>
                                            <DialogContent className="sm:max-w-[425px]">
                                                <DialogHeader>
                                                    <DialogTitle>Satır Detayları ve İskontolar</DialogTitle>
                                                    <DialogDescription>
                                                        {activeRowIndex !== null ? watchedItems[activeRowIndex]?.productName || `${activeRowIndex + 1}. Satır` : ""} için iskonto ve stopaj uygulayın.
                                                    </DialogDescription>
                                                </DialogHeader>

                                                {activeRowIndex !== null && (
                                                    <div className="grid gap-4 py-4">
                                                        {/* 1. İSKONTO */}
                                                        <div className="flex items-center justify-between gap-4">
                                                            <Label className="w-24 text-sm">1. İskonto</Label>
                                                            <div className="flex flex-1 gap-2">
                                                                <Input
                                                                    type="number"
                                                                    min="0"
                                                                    value={watchedItems[activeRowIndex]?.discount1 === "" ? "" : watchedItems[activeRowIndex]?.discount1 || 0}
                                                                    onChange={(e) => updateItem(activeRowIndex, "discount1", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))}
                                                                    className="h-9"
                                                                />
                                                                <Select
                                                                    value={watchedItems[activeRowIndex]?.discount1Type || "PERCENT"}
                                                                    onValueChange={(val) => {
                                                                        updateItem(activeRowIndex, "discount1Type", val);
                                                                    }}
                                                                >
                                                                    <SelectTrigger className="w-20 h-9"><SelectValue /></SelectTrigger>
                                                                    <SelectContent><SelectItem value="PERCENT">%</SelectItem><SelectItem value="AMOUNT">₺</SelectItem></SelectContent>
                                                                </Select>
                                                            </div>
                                                        </div>

                                                        {/* 2. İSKONTO */}
                                                        <div className="flex items-center justify-between gap-4">
                                                            <Label className="w-24 text-sm">2. İskonto</Label>
                                                            <div className="flex flex-1 gap-2">
                                                                <Input
                                                                    type="number"
                                                                    min="0"
                                                                    value={watchedItems[activeRowIndex]?.discount2 === "" ? "" : watchedItems[activeRowIndex]?.discount2 || 0}
                                                                    onChange={(e) => updateItem(activeRowIndex, "discount2", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))}
                                                                    className="h-9"
                                                                />
                                                                <Select
                                                                    value={watchedItems[activeRowIndex]?.discount2Type || "PERCENT"}
                                                                    onValueChange={(val) => {
                                                                        updateItem(activeRowIndex, "discount2Type", val);
                                                                    }}
                                                                >
                                                                    <SelectTrigger className="w-20 h-9"><SelectValue /></SelectTrigger>
                                                                    <SelectContent><SelectItem value="PERCENT">%</SelectItem><SelectItem value="AMOUNT">₺</SelectItem></SelectContent>
                                                                </Select>
                                                            </div>
                                                        </div>

                                                        {/* 3. İSKONTO */}
                                                        <div className="flex items-center justify-between gap-4">
                                                            <Label className="w-24 text-sm">3. İskonto</Label>
                                                            <div className="flex flex-1 gap-2">
                                                                <Input
                                                                    type="number"
                                                                    min="0"
                                                                    value={watchedItems[activeRowIndex]?.discount3 === "" ? "" : watchedItems[activeRowIndex]?.discount3 || 0}
                                                                    onChange={(e) => updateItem(activeRowIndex, "discount3", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))}
                                                                    className="h-9"
                                                                />
                                                                <Select
                                                                    value={watchedItems[activeRowIndex]?.discount3Type || "PERCENT"}
                                                                    onValueChange={(val) => {
                                                                        updateItem(activeRowIndex, "discount3Type", val);
                                                                    }}
                                                                >
                                                                    <SelectTrigger className="w-20 h-9"><SelectValue /></SelectTrigger>
                                                                    <SelectContent><SelectItem value="PERCENT">%</SelectItem><SelectItem value="AMOUNT">₺</SelectItem></SelectContent>
                                                                </Select>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}

                                                <DialogFooter>
                                                    <Button type="button" onClick={closeDiscountDialog}>Tamam</Button>
                                                </DialogFooter>
                                            </DialogContent>
                                        </Dialog>
                                    </div> {/* closes outer items wrapper div (opened at CardContent level) */}
                                </CardContent>

                                <CardFooter className="p-8 flex flex-col md:flex-row gap-8 items-start justify-between border-t bg-muted/5">
                                    <div className="w-full md:w-1/2 space-y-2">
                                        <Label htmlFor="notes">Müşteri Notları</Label>
                                        <Textarea id="notes" {...form.register("notes")} placeholder="Teklif hakkında notlar..." className="min-h-[120px] resize-none bg-background" />
                                    </div>
                                    <div className="w-full md:w-[400px] bg-background p-6 rounded-xl border shadow-sm space-y-3">
                                        {/* --- HESAPLAMA VE TOPLAMLAR ALANI --- */}
                                        <div className="space-y-3">

                                            {/* 1. ARA TOPLAM VE MENÜ */}
                                            <div className="flex justify-between items-center text-sm">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-medium text-foreground">Ara Toplam</span>
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="icon"
                                                                className="h-8 w-8 shadow-sm transition-all bg-white border-input"
                                                            >
                                                                <Plus className="h-4 w-4 text-black" />
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="start" className="w-52">
                                                            <DropdownMenuItem onClick={() => setShowGeneralDiscount(true)} disabled={showGeneralDiscount}>
                                                                Ara Toplam İndirimi Ekle
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem onClick={() => setShowWithholding(true)} disabled={showWithholding}>
                                                                Stopaj Ekle (%)
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                                <span className="font-mono">{getCurrencySymbol(currency)}{totals.subTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                            </div>

                                            {/* ADIM 2: SATIR İSKONTOLARI (sadece > 0 ise) */}
                                            {totals.lineDiscountTotal > 0 && (
                                                <div className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1">
                                                    <span className="text-muted-foreground">Satır İskontoları</span>
                                                    <span className="text-destructive font-mono font-medium">
                                                        -{getCurrencySymbol(currency)}{totals.lineDiscountTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* ADIM 3: ARA TOPLAM İNDİRİMİ (kullanıcı açtıysa) */}
                                            {showGeneralDiscount && (
                                                <div className="flex justify-between items-center group animate-in fade-in slide-in-from-top-1 bg-muted/30 p-1.5 rounded-md mt-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <Button type="button" onClick={() => { setShowGeneralDiscount(false); form.setValue("generalDiscount", ""); }} variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></Button>
                                                        <span className="text-sm text-muted-foreground font-medium">Ara Toplam İsk.</span>
                                                        <div className="flex items-center">
                                                            <Input
                                                                type="number"
                                                                className="w-16 h-7 text-right text-xs rounded-r-none border-r-0 focus-visible:ring-0"
                                                                placeholder="0"
                                                                {...form.register("generalDiscount", { setValueAs: (v) => (v === "" || Number.isNaN(Number(v)) ? "" : parseFloat(v)) })}
                                                            />
                                                            <Select
                                                                value={form.watch("generalDiscountType") || "PERCENT"}
                                                                onValueChange={(val) => form.setValue("generalDiscountType", val, { shouldValidate: true, shouldDirty: true })}
                                                            >
                                                                <SelectTrigger className="w-10 h-7 rounded-l-none px-1.5 text-xs font-medium focus:ring-0 focus:ring-offset-0 border-l-border bg-muted/20 flex items-center justify-center">
                                                                    <span>{form.watch("generalDiscountType") === "PERCENT" ? "%" : "₺"}</span>
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="PERCENT" className="text-xs font-medium">% Yüzde</SelectItem>
                                                                    <SelectItem value="AMOUNT" className="text-xs font-medium">₺ Tutar</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                    </div>
                                                    <span className="text-sm text-destructive font-mono">-{getCurrencySymbol(currency)}{(totals.generalDiscountAmount ?? 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            )}

                                            {/* ADIM 4: BRÜT TOPLAM — En az bir iskonto varsa her zaman görünür */}
                                            {(totals.lineDiscountTotal > 0 || totals.generalDiscountAmount > 0) && (
                                                <div className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1 border-t pt-2 mt-1">
                                                    <span className="font-semibold text-foreground">Brüt Toplam</span>
                                                    <span className="font-mono font-semibold">
                                                        {getCurrencySymbol(currency)}{totals.netTaxBase.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* ÖTV DÖKÜMÜ — Orana/Türe göre her biri ayrı satır */}
                                            {totals.otvDetails.map((d, i) => (
                                                <div key={`otv-${i}`} className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1">
                                                    <span className="text-muted-foreground">
                                                        {d.type === "PERCENT" ? `ÖTV (%${d.rate})` : `ÖTV (₺${d.rate} sabit)`}
                                                    </span>
                                                    <span className="font-mono">{getCurrencySymbol(currency)}{d.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            ))}

                                            {/* ÖİV DÖKÜMÜ */}
                                            {totals.oivDetails.map((d, i) => (
                                                <div key={`oiv-${i}`} className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1">
                                                    <span className="text-muted-foreground">
                                                        {d.type === "PERCENT" ? `ÖİV (%${d.rate})` : `ÖİV (₺${d.rate} sabit)`}
                                                    </span>
                                                    <span className="font-mono">{getCurrencySymbol(currency)}{d.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            ))}

                                            {/* KDV DÖKÜMÜ — tek oran varsa yanında Tevkifat dropdown */}
                                            {totals.taxDetails.map((d, i) => (
                                                <div key={`kdv-${i}`} className="flex justify-between items-center text-sm mt-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-muted-foreground">KDV (%{d.rate})</span>
                                                        {/* Tek kdv oranı varsa buton burada */}
                                                        {i === 0 && totals.taxDetails.length === 1 && (
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger asChild>
                                                                    <Button type="button" variant="outline" size="icon" className="h-8 w-8 shadow-sm transition-all bg-white border-input">
                                                                        <Plus className="h-4 w-4 text-black" />
                                                                    </Button>
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="start" className="w-52">
                                                                    <DropdownMenuLabel className="text-xs text-muted-foreground">KDV Tevkifatı</DropdownMenuLabel>
                                                                    <DropdownMenuSeparator />
                                                                    <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 10)}>Tümüne Tevkifat (10/10)</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 9)}>9/10 Tevkifat Uygula</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 7)}>7/10 Tevkifat Uygula</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 5)}>5/10 Tevkifat Uygula</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 4)}>4/10 Tevkifat Uygula</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 3)}>3/10 Tevkifat Uygula</DropdownMenuItem>
                                                                    <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 2)}>2/10 Tevkifat Uygula</DropdownMenuItem>
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        )}
                                                    </div>
                                                    <span className="font-mono">{getCurrencySymbol(currency)}{d.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            ))}

                                            {/* Toplam KDV özet satırı — SADECE birden fazla oran varsa + buton burada */}
                                            {totals.taxDetails.length > 1 && (
                                                <div className="flex justify-between items-center text-sm font-medium border-t pt-1.5 mt-0.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-muted-foreground">Toplam KDV</span>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button type="button" variant="outline" size="icon" className="h-8 w-8 shadow-sm transition-all bg-white border-input">
                                                                    <Plus className="h-4 w-4 text-black" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="start" className="w-52">
                                                                <DropdownMenuLabel className="text-xs text-muted-foreground">KDV Tevkifatı</DropdownMenuLabel>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 10)}>Tümüne Tevkifat (10/10)</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 9)}>9/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 7)}>7/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 5)}>5/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 4)}>4/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 3)}>3/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 2)}>2/10 Tevkifat Uygula</DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                    <span className="font-mono">{getCurrencySymbol(currency)}{totals.taxTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            )}

                                            {/* KDV yoksa fallback dropdown */}
                                            {totals.taxDetails.length === 0 && (
                                                <div className="flex justify-between items-center text-sm mt-2">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-muted-foreground">Toplam KDV</span>
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <Button type="button" variant="outline" size="icon" className="h-8 w-8 shadow-sm transition-all bg-white border-input">
                                                                    <Plus className="h-4 w-4 text-black" />
                                                                </Button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="start" className="w-52">
                                                                <DropdownMenuLabel className="text-xs text-muted-foreground">KDV Tevkifatı</DropdownMenuLabel>
                                                                <DropdownMenuSeparator />
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 10)}>Tümüne Tevkifat (10/10)</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 9)}>9/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 7)}>7/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 5)}>5/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 4)}>4/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 3)}>3/10 Tevkifat Uygula</DropdownMenuItem>
                                                                <DropdownMenuItem onClick={() => form.setValue("tevkifatRate", 2)}>2/10 Tevkifat Uygula</DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                    <span className="font-mono">{getCurrencySymbol(currency)}0,00</span>
                                                </div>
                                            )}

                                            {/* TEVKİFAT GÖSTERİM SATIRI (Seçilmişse görünür) */}
                                            {(form.watch("tevkifatRate") ?? 0) > 0 && (
                                                <div className="flex justify-between items-center group animate-in fade-in slide-in-from-top-1 bg-muted/30 p-1.5 rounded-md mt-1">
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            type="button"
                                                            onClick={() => form.setValue("tevkifatRate", 0)}
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-5 w-5 text-muted-foreground hover:text-destructive"
                                                        >
                                                            <X className="h-3 w-3" />
                                                        </Button>
                                                        <span className="text-sm text-muted-foreground font-medium">
                                                            Tevkifat ({form.watch("tevkifatRate") === 10 ? "Tümü" : `${form.watch("tevkifatRate")}/10`})
                                                        </span>
                                                    </div>
                                                    <span className="text-sm text-destructive font-mono">
                                                        -{getCurrencySymbol(currency)}{totals.tevkifatAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* 5. STOPAJ EKRANI (KDV'nin altında) */}
                                            {showWithholding && (
                                                <div className="flex justify-between items-center group animate-in fade-in slide-in-from-top-1 bg-muted/30 p-1.5 rounded-md mt-1">
                                                    <div className="flex items-center gap-2">
                                                        <Button type="button" onClick={() => { setShowWithholding(false); setWithholdingRate(0); }} variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></Button>
                                                        <span className="text-sm text-muted-foreground font-medium">Stopaj Oranı</span>
                                                        <div className="relative">
                                                            <Input value={withholdingRate === "" ? "" : withholdingRate} onChange={e => setWithholdingRate(e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} className="w-16 h-7 text-right text-xs pr-5" type="number" min="0" placeholder="20" />
                                                            <span className="absolute right-1 top-1.5 text-xs text-muted-foreground">%</span>
                                                        </div>
                                                    </div>
                                                    <span className="text-sm text-destructive font-mono">-{getCurrencySymbol(currency)}{totals.withholdingAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            )}

                                            {/* 5. GENEL TOPLAM */}
                                            <div className="border-t pt-3 mt-2">
                                                <div className="flex justify-between items-center">
                                                    <span className="text-lg font-bold">Genel Toplam</span>
                                                    <span className="text-xl font-bold text-primary font-mono">{getCurrencySymbol(currency)}{totals.grandTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            </div>

                                        </div>
                                    </div>
                                </CardFooter>
                            </Card>
                        </div>

                        {/* --- RIGHT COLUMN: STICKY CUSTOMER INFO (25%) --- */}
                        <div className="hidden lg:block lg:col-span-3 space-y-6">
                            {!contactId && (
                                <Card className="bg-muted/30 border-dashed">
                                    <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-4">
                                        <div className="size-16 rounded-full bg-muted flex items-center justify-center">
                                            <User className="size-8 text-muted-foreground" />
                                        </div>
                                        <div className="space-y-2">
                                            <h3 className="font-semibold text-lg">Müşteri Seçilmedi</h3>
                                            <p className="text-sm text-muted-foreground">Lütfen soldan müşteri seçiniz.</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            {contactId && (() => {
                                const contact = contacts.find((c) => c.id === contactId);
                                if (!contact) return null;
                                return (
                                    <Card className="border shadow-sm overflow-hidden">
                                        <div className="bg-muted/30 p-4 border-b">
                                            <h3 className="font-semibold flex items-center gap-2"><UserCheck className="size-4 text-primary" />Müşteri Kartı</h3>
                                        </div>
                                        <CardContent className="p-6 space-y-4">
                                            <div className="text-xl font-bold text-primary">{contact.name}</div>
                                            {contact.taxNumber && <span className="inline-flex items-center px-2 py-1 rounded-md bg-muted text-xs font-mono text-muted-foreground">VKN: {contact.taxNumber}</span>}
                                            {contact.email && <div className="flex items-center gap-2 text-sm"><Mail className="size-4 text-muted-foreground" />{contact.email}</div>}
                                            {contact.phone && <div className="flex items-center gap-2 text-sm"><Phone className="size-4 text-muted-foreground" />{contact.phone}</div>}
                                            {(contact.address || contact.city) && <div className="flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="size-4 mt-0.5 shrink-0" /><span>{contact.address}{contact.address && contact.city && <br />}{contact.district && `${contact.district} / `}{contact.city}</span></div>}
                                        </CardContent>
                                    </Card>
                                );
                            })()}
                        </div>
                    </div>

                </div> {/* End of Layout Wrapper */}

                {/* --- DOCK SAFE AREA (GÖRÜNMEZ TAMPON) --- */}
                {/* Bu alan, fixed dock'un içeriği kapatmasını önler. Sabit yüksekliktedir. */}
                <div className="h-[85px] w-full" aria-hidden="true" />

            </form >
        </Form >
    );
}
