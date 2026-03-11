"use client";

import { useState, useEffect, useTransition, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { tr } from "date-fns/locale";

import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Plus, Trash2, Save, User, Check, Search, Mail, Phone, Building2, UserCheck, UserPlus, Package, MapPin, X, CalendarIcon, FileText, Wallet, Pencil, Receipt, CalendarClock, Tags, Coins, Truck, Landmark, FileSignature, IdCard, Map, MapPinned, Banknote } from "lucide-react";
import { PriceDiscountPanel, type DiscountPreset } from "@/components/invoices/price-discount-panel";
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
import { createInvoice } from "@/lib/actions/invoices";
import { toast } from "sonner";
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";

interface Contact {
    id: string;
    name: string;
    email?: string | null;
    phone?: string | null;
    address?: string | null;
    city?: string | null;
    district?: string | null;
    balance?: number | null;
    currentBalance?: number;
    taxNumber?: string | null;
}

interface Product {
    id: string;
    name: string;
    sellingPrice: any;
    taxRate: any;
}

interface PurchaseInvoiceFormProps {
    contacts: Contact[];
    products: Product[];
    priceLists: any[];
    warehouses: any[];
    accounts: any[];
    salesCategories: any[];
    personnelCategories: any[];
    discountPresets?: import("@/components/invoices/price-discount-panel").DiscountPreset[];
    initialValues?: any;
    initialInvoiceNumber?: string;
}

interface InvoiceItem {
    productId: string;
    productName: string;
    warehouseId: string;
    isNewProduct?: boolean;
    quantity: number | "";
    unit?: string;
    unitPrice: number | "";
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
export function PurchaseInvoiceForm({ contacts, products, priceLists, warehouses, accounts, salesCategories, personnelCategories, discountPresets, initialValues, initialInvoiceNumber }: PurchaseInvoiceFormProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [isPending, startTransition] = useTransition();

    // Customer Mode State
    const [customerMode, setCustomerMode] = useState<"existing" | "new">(
        initialValues?.customerMode === "REGISTERED" ? "existing" : (searchParams.get("mode") === "new_customer" ? "new" : "existing")
    );

    // Form state (Geçikme olmaması için doğrudan prop'tan alıyoruz)
    const [invoiceNumber, setInvoiceNumber] = useState(initialValues?.invoiceNumber || initialInvoiceNumber || "");
    const [contactId, setContactId] = useState(initialValues?.contactId || "");

    // New Customer State
    const [newCustomerName, setNewCustomerName] = useState("");
    const [newCustomerEmail, setNewCustomerEmail] = useState("");
    const [newCustomerPhone, setNewCustomerPhone] = useState("");
    const [newCustomerTaxNumber, setNewCustomerTaxNumber] = useState("");
    const [newCustomerTaxOffice, setNewCustomerTaxOffice] = useState("");
    const [newCustomerAddress, setNewCustomerAddress] = useState("");
    const [newCustomerCity, setNewCustomerCity] = useState("");
    const [newCustomerDistrict, setNewCustomerDistrict] = useState("");

    // Price List State
    const defaultPriceListId = priceLists.find((pl: any) => pl.isDefault)?.id || "";
    const [priceListId, setPriceListId] = useState<string>(initialValues?.priceListId || defaultPriceListId);

    // Discount Preset State
    const [selectedDiscountPresetId, setSelectedDiscountPresetId] = useState<string | null>(null);
    const [selectedDiscountPreset, setSelectedDiscountPreset] = useState<DiscountPreset | null>(null);

    // Overwrite Protection State: pending preset waiting for user confirm
    const [pendingPreset, setPendingPreset] = useState<DiscountPreset | null>(null);
    const [overwriteDialogOpen, setOverwriteDialogOpen] = useState(false);

    // Type Precision Guard: parse Decimal/string percentage to safely-rounded float (Cents guard)
    const parsePresetPercentage = (value: number | string | null | undefined): number =>
        value != null ? Math.round(Number(value) * 100) / 100 : 0;

    // Core application function (scope: "all" | "empty")
    // Uses fields (not getValues) to preserve RHF internal IDs → flicker-free replace().
    // Maps preset.percentage → discount1, preset.percentage2 → discount2, preset.percentage3 → discount3.
    const executeApplyDiscount = (preset: DiscountPreset, scope: "all" | "empty") => {
        const pct1 = parsePresetPercentage(preset.percentage);
        const pct2 = parsePresetPercentage(preset.percentage2);
        const pct3 = parsePresetPercentage(preset.percentage3);
        setSelectedDiscountPresetId(preset.id);
        setSelectedDiscountPreset(preset);

        // useFieldArray'den gelen fields kullanılıyor (ID'ler korunur)
        const updatedItems = fields.map((field, idx) => {
            const currentValues = form.getValues(`items.${idx}`);

            // SAFE_APPLY mantığı: herhangi bir iskonto var mı?
            const hasExisting =
                Number(currentValues.discount1 || 0) > 0 ||
                Number(currentValues.discount2 || 0) > 0 ||
                Number(currentValues.discount3 || 0) > 0;

            if (scope === "all" || !hasExisting) {
                return {
                    ...field,                     // 1. RHF internal ID korunur (Titreme olmaz)
                    ...currentValues,             // 2. Formdaki taze veriler
                    discount1: pct1 > 0 ? pct1 : "",
                    discount1Type: "PERCENT",
                    discount2: pct2 > 0 ? pct2 : "",
                    discount2Type: "PERCENT",
                    discount3: pct3 > 0 ? pct3 : "",
                    discount3Type: "PERCENT",
                };
            }

            // Kriterlere uymuyorsa satırı olduğu gibi bırak
            return { ...field, ...currentValues };
        });

        // Atomic ve Titremesiz (Flicker-free) Render
        replace(updatedItems);
    };

    // Clear all 3 cascading discount channels from preset-applied rows (PERCENT type)
    const clearDiscountFromAll = () => {
        const cleared = fields.map((field, idx) => {
            const currentValues = form.getValues(`items.${idx}`) as any;
            if (currentValues.discount1Type === "PERCENT" && Number(currentValues.discount1 || 0) > 0) {
                return {
                    ...field, ...currentValues,
                    discount1: "", discount1Type: "PERCENT",
                    discount2: "", discount2Type: "PERCENT",
                    discount3: "", discount3Type: "PERCENT",
                };
            }
            return { ...field, ...currentValues };
        });
        replace(cleared); // Atomic, no flicker
    };

    // Overwrite Protection gate — checks if any item already has a discount before applying
    // When preset.id is empty string, it signals a Deselect action.
    const applyDiscountToAll = (preset: DiscountPreset) => {
        // ── Deselect path: clear state + wipe PERCENT discounts from all rows ──
        if (!preset.id) {
            setSelectedDiscountPresetId(null);
            setSelectedDiscountPreset(null);
            clearDiscountFromAll();
            toast.info("İskonto kaldırıldı.", { duration: 2500 });
            return;
        }

        // ── Apply path: check for existing discounts first ──
        const currentItems = (form.getValues("items") || []) as any[];
        const hasAnyDiscount = currentItems.some(
            (item) => Number(item.discount1 || 0) > 0 || Number(item.discount2 || 0) > 0 || Number(item.discount3 || 0) > 0
        );
        if (hasAnyDiscount) {
            setPendingPreset(preset);
            setOverwriteDialogOpen(true);
        } else {
            executeApplyDiscount(preset, "all");
        }
    };

    // Supplier Context Sync: reset selected preset if it doesn't match the new contactId
    useEffect(() => {
        if (!selectedDiscountPreset) return;
        // Capture name before clearing state to prevent closure stale reference in toast
        const presetName = selectedDiscountPreset.name;
        const isGlobal = !selectedDiscountPreset.contactId;
        const matchesNewContact = selectedDiscountPreset.contactId === contactId;
        if (!isGlobal && !matchesNewContact) {
            setSelectedDiscountPresetId(null);
            setSelectedDiscountPreset(null);
            toast.warning("Tedarikçi değişti.", {
                description: `"${presetName}" iskontosu yeni tedarikçiye uygun olmadığından iptal edildi.`,
                duration: 5000,
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [contactId]);

    // Currency and Payment Terms
    const [currency, setCurrency] = useState<string>(initialValues?.currency || "TRY");
    const [paymentTerms, setPaymentTerms] = useState<string>(initialValues?.paymentTerms || "0");

    const [issueDate, setIssueDate] = useState<Date>(initialValues?.date || new Date());
    const [customDueDate, setCustomDueDate] = useState<Date | undefined>(initialValues?.customDueDate || undefined);

    const [showEInvoice, setShowEInvoice] = useState(false);
    const [showOrder, setShowOrder] = useState(false);

    // Withholding State (used in payload, totals calc, and UI toggle)
    const [withholdingRate, setWithholdingRate] = useState<number | "">(initialValues?.withholdingRate || "");
    const [showWithholding, setShowWithholding] = useState(Boolean(initialValues?.withholdingRate));

    // Dialog state for row discounts
    const [activeRowIndex, setActiveRowIndex] = useState<number | null>(null);
    const closeDiscountDialog = () => setActiveRowIndex(null);

    // Zod Schema (Sınır değerleri eklendi)
    const invoiceSchema = z.object({
        invoiceCategory: z.string().min(1, "Kategori seçilmelidir."),
        invoiceManager: z.string().min(1, "Sorumlu seçilmelidir."),
        tevkifatRate: z.number().optional(),
        generalDiscount: z.union([z.number(), z.literal("")]).optional(),
        generalDiscountType: z.string().optional(),
        currency: z.string().default("TRY"),
        title: z.string().optional(),
        notes: z.string().optional(),
        eInvoiceSeries: z.string().optional(),
        eInvoiceSequence: z.string().optional(),
        orderNo: z.string().optional(),
        orderDate: z.date().optional(),
        paymentStatus: z.enum(["UNPAID", "PAID"]).default("UNPAID"),
        collectionDate: z.date().optional(),
        accountId: z.string().optional(),
        paymentDescription: z.string().optional(),
        stockMovement: z.enum(["FULL", "NONE", "PARTIAL"]).default("FULL"),
        // Gelecekte react-hook-form ile birleştirildiğinde devreye girecek array boundary
        items: z.array(z.any()).min(1, "En az bir kalem eklemelisiniz").optional()
    });

    const form = useForm({
        shouldUnregister: false,
        resolver: zodResolver(invoiceSchema),
        defaultValues: {
            invoiceCategory: "",
            invoiceManager: "",
            tevkifatRate: initialValues?.tevkifatRate || 0,
            generalDiscount: initialValues?.generalDiscount || "",
            generalDiscountType: initialValues?.generalDiscountType || "PERCENT",
            currency: initialValues?.currency || "TRY",
            title: initialValues?.title || "",
            notes: initialValues?.notes || "",
            eInvoiceSeries: "",
            eInvoiceSequence: "",
            orderNo: "",
            orderDate: undefined,
            paymentStatus: initialValues?.paymentStatus || "UNPAID",
            collectionDate: undefined,
            accountId: "",
            paymentDescription: "",
            stockMovement: initialValues?.stockMovement || "FULL",
            items: initialValues?.items?.map((item: any) => ({
                ...item,
                showDescription: item.showDescription || Boolean(item.description && item.description.length > 0),
                showOtv: item.showOtv || Boolean(item.otv && Number(item.otv) > 0),
                showOiv: item.showOiv || Boolean(item.oiv && Number(item.oiv) > 0),
                showDisc1: item.showDisc1 || Boolean(item.discount1 && Number(item.discount1) > 0),
                showDisc2: item.showDisc2 || Boolean(item.discount2 && Number(item.discount2) > 0),
                showDisc3: item.showDisc3 || Boolean(item.discount3 && Number(item.discount3) > 0),
            })) || [
                    { productId: "", productName: "", warehouseId: "", quantity: 1, unit: "Adet", unitPrice: 0, taxRate: 0, showDescription: false, showOtv: false, showOiv: false, showDisc1: false, showDisc2: false, showDisc3: false }
                ]
        },
    });

    const { fields, append, remove, replace } = useFieldArray({
        control: form.control,
        name: "items"
    });

    // We watch the items to calculate totals. This runs whenever items change 
    const watchedItems = useWatch({
        control: form.control,
        name: "items"
    }) as InvoiceItem[];

    // Stok durumu (FULL/NONE/PARTIAL) — single subscription, performans için useWatch
    const stockMovement = useWatch({
        control: form.control,
        name: "stockMovement",
    });

    // Type-safe guard for the architectural standard if needed elsewhere
    const isFullStock = stockMovement === "FULL";
    const isNoneStock = stockMovement === "NONE";
    const isPartialStock = stockMovement === "PARTIAL";

    // Watch payment status for Reactive UI logic
    const watchedPaymentStatus = form.watch("paymentStatus");

    useEffect(() => {
        if (watchedPaymentStatus === "PAID") {
            setPaymentTerms("0");
            setCustomDueDate(undefined);
        }
    }, [watchedPaymentStatus]);

    // SATIRLARI OTOMATİK GENİŞLETME (AUTO-EXPAND ON HYDRATION)
    // Sadece component ilk yüklendiğinde ve initialValues varsa form state'ine bas
    useEffect(() => {
        if (initialValues?.items && initialValues.items.length > 0) {
            form.setValue("items", initialValues.items.map((item: any) => ({
                ...item,
                // Eğer veri varsa göster, yoksa var olan default show flag'ini kullan
                showDescription: item.showDescription || Boolean(item.description && item.description.length > 0),
                showOtv: item.showOtv || Boolean(item.otv && Number(item.otv) > 0),
                showOiv: item.showOiv || Boolean(item.oiv && Number(item.oiv) > 0),
                showDisc1: item.showDisc1 || Boolean(item.discount1 && Number(item.discount1) > 0),
                showDisc2: item.showDisc2 || Boolean(item.discount2 && Number(item.discount2) > 0),
                showDisc3: item.showDisc3 || Boolean(item.discount3 && Number(item.discount3) > 0),
            })));
        }
    }, [form, initialValues]);

    useEffect(() => {
        console.log("🕵️ UI DEBUG - WATCHED ITEMS AFTER INIT:", watchedItems);
        console.log("🕵️ UI DEBUG - INITIAL VALUES ITEMS:", initialValues?.items);
    }, [watchedItems, initialValues]);

    const [showGeneralDiscount, setShowGeneralDiscount] = useState(Boolean(initialValues?.generalDiscount));

    // Smart Search States
    const [openCustomer, setOpenCustomer] = useState(false);
    const [customerQuery, setCustomerQuery] = useState("");
    const [openComboboxIndex, setOpenComboboxIndex] = useState<number | null>(null);

    const addItem = () => {
        append({
            productId: "",
            productName: "",
            warehouseId: "",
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

    const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
        form.setValue(`items.${index}.${field}` as any, value);

        // Auto-fill price and tax when product is selected
        if (field === "productId") {
            const product = products.find((p: any) => p.id === value);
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
        const product = products.find((p: any) => p.id === productId);
        if (!product) return 0;

        let finalPrice = Number(product.sellingPrice);
        if (!currentPriceListId || currentPriceListId === "default") return finalPrice;

        const priceList = priceLists.find((pl: any) => pl.id === currentPriceListId);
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

    // Handle price list changes
    const handlePriceListChange = (newPriceListId: string) => {
        setPriceListId(newPriceListId);

        // Update all existing item prices
        watchedItems.forEach((item, index) => {
            if (item.productId) {
                const newPrice = calculatePrice(item.productId, newPriceListId);
                form.setValue(`items.${index}.unitPrice` as any, newPrice);
            }
        });
    };

    // Kuruş hassasiyeti için dışarıdan import edildi: math.ts
    const watchedGeneralDiscount = form.watch("generalDiscount");
    const watchedGeneralDiscountType = form.watch("generalDiscountType");
    const watchedTevkifatRate = form.watch("tevkifatRate");

    // İLK RENDER'DA ZORUNLU HESAPLAMA (FORCE CALCULATE ON MOUNT)
    useEffect(() => {
        // Form initialValues ile (tekliften dönüşerek) açılmışsa, tutarları anında hesapla!
        if (initialValues && initialValues.items && initialValues.items.length > 0) {
            calculateTotals();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialValues]); // Sadece initialData geldiğinde/değiştiğinde 1 kez çalışır

    const calculateTotals = () => {
        return calculateDocumentTotals({
            items: watchedItems || [],
            generalDiscount: showGeneralDiscount ? (watchedGeneralDiscount || 0) : 0,
            generalDiscountType: (watchedGeneralDiscountType as "PERCENT" | "AMOUNT") || "PERCENT",
            withholdingRate: showWithholding ? (withholdingRate || 0) : 0,
            tevkifatRate: watchedTevkifatRate || 0,
        });
    };

    const totals = calculateTotals();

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
        if (isSubmitting || isPending) return;

        // Customer validation based on mode
        if (customerMode === "existing" && !contactId) {
            toast.error("Lütfen bir müşteri seçin");
            return;
        }

        if (customerMode === "new" && !newCustomerName.trim()) {
            toast.error("Lütfen firma/kişi unvanını girin");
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
                description: "Tüm kalem satırlarında geçerli bir pozitif miktar girilmelidir.",
                position: "top-right",
            });
            return;
        }

        if (watchedItems.some(item => Number(item.unitPrice) < 0)) {
            toast.error("Birim fiyat negatif (0'dan küçük) olamaz.", { position: "top-right" });
            return;
        }

        // İskonto oran kontrolü (%100'ü geçemez)
        if (watchedItems.some(item =>
            (item.discount1Type === "PERCENT" && Number(item.discount1) > 100) ||
            (item.discount2Type === "PERCENT" && Number(item.discount2) > 100) ||
            (item.discount3Type === "PERCENT" && Number(item.discount3) > 100)
        )) {
            toast.error("Satır iskontosu %100'den büyük olamaz.", { position: "top-right" });
            return;
        }

        // İskonto tutar kontrolü (Satır toplamını geçemez)
        if (watchedItems.some(item => {
            const lineTotal = Number(item.quantity || 0) * Number(item.unitPrice || 0);
            let totalDiscount = 0;
            if (item.discount1Type === "AMOUNT") totalDiscount += Number(item.discount1 || 0);
            if (item.discount2Type === "AMOUNT") totalDiscount += Number(item.discount2 || 0);
            if (item.discount3Type === "AMOUNT") totalDiscount += Number(item.discount3 || 0);
            return totalDiscount > lineTotal;
        })) {
            toast.error("İskonto tutarı, satır tutarından (Miktar x Birim Fiyat) büyük olamaz.", { position: "top-right" });
            return;
        }

        const currentTevkifat = form.watch("tevkifatRate");
        if (currentTevkifat && Number(currentTevkifat) > 10) {
            toast.error("Tevkifat oranı en fazla 10/10 olabilir.", { position: "top-right" });
            return;
        }

        if (showWithholding && withholdingRate && Number(withholdingRate) > 100) {
            toast.error("Stopaj oranı %100'den büyük olamaz.", { position: "top-right" });
            return;
        }

        setIsSubmitting(true);

        const formValues = form.getValues();

        // 🚀 EFSANEVİ AKILLI DENETİM (SMART VALIDATION)
        let finalStockMovement = formValues.stockMovement;

        if (formValues.stockMovement === "PARTIAL") {
            // Faturadaki tüm satırları kontrol et. Acaba hiç stoksuz seçilmiş satır var mı?
            const hasNoStockItems = watchedItems.some(item => !item.warehouseId || item.warehouseId === "");

            // Eğer hiçbir satırda stoksuz işlem yoksa (yani hepsine normal depo seçilmişse), PARTIAL'ı iptal et ve FULL yap.
            if (!hasNoStockItems) {
                finalStockMovement = "FULL";
            }
        }

        const payload = {
            invoiceNumber,
            title: formValues.title?.trim() || undefined,
            // 2. 🚨 KRİTİK HATA ÇÖZÜMÜ: Frontend State'ini Backend Enum'una Çevir!
            // Eğer customerMode "existing" ise "REGISTERED" yolla, aksi halde "NEW" yolla.
            customerMode: (customerMode === "existing")
                ? "REGISTERED"
                : "NEW",
            contactId: customerMode === "existing" ? contactId : undefined,
            newCustomer: customerMode === "new" ? {
                name: newCustomerName.trim(),
                email: newCustomerEmail.trim() || undefined,
                phone: newCustomerPhone.trim() || undefined,
                taxNumber: newCustomerTaxNumber.trim() || undefined,
                taxOffice: newCustomerTaxOffice.trim() || undefined,
                address: newCustomerAddress.trim() || undefined,
                city: newCustomerCity.trim() || undefined,
                district: newCustomerDistrict.trim() || undefined,
            } : undefined,
            priceListId: priceListId === "default" ? undefined : priceListId,
            currency,
            paymentTerms,
            // Timezone safe dates: lock hour to noon UTC so local GMT+3/GMT-8 offsets never tip it to a different calendar day
            date: new Date(format(issueDate, "yyyy-MM-dd") + "T12:00:00.000Z"),
            validUntil: new Date(format(issueDate, "yyyy-MM-dd") + "T12:00:00.000Z"), // validUntil is required by API, defaulting to creation date
            dueDate: paymentTerms === "custom" && customDueDate ? new Date(format(new Date(customDueDate), "yyyy-MM-dd") + "T12:00:00.000Z") : undefined,
            notes: formValues.notes || undefined,
            stockMovement: finalStockMovement,
            paymentStatus: formValues.paymentStatus,
            accountId: formValues.accountId || undefined,
            collectionDate: formValues.collectionDate || undefined,
            items: watchedItems.map(item => ({
                productId: item.productId,
                productName: item.productName,
                warehouseId: item.warehouseId,
                isNewProduct: item.isNewProduct ?? false,
                unit: item.unit ?? "Adet",
                quantity: Number(item.quantity) || 0,
                unitPrice: Number(item.unitPrice) || 0,
                taxRate: Number(item.taxRate) || 0,
            })),
            subTotal: totals.subTotal,
            taxTotal: totals.taxTotal,
            grandTotal: totals.grandTotal,
            discountTotal: totals.discountTotal,
            withholdingAmount: totals.withholdingAmount,
            withholdingRate: withholdingRate === "" ? 0 : withholdingRate,
            tevkifatRate: parseInt(formValues.tevkifatRate?.toString() || "0", 10),
            tevkifatAmount: totals.tevkifatAmount,
            salesCategoryId: formValues.invoiceCategory || undefined,
            personnelId: formValues.invoiceManager || undefined,
            generalDiscount: showGeneralDiscount ? (parseFloat(formValues.generalDiscount?.toString() || "0")) : 0,
            generalDiscountType: formValues.generalDiscountType || "PERCENT",
            type: "PURCHASE" as any, // Injected to enforce purchase logic
        };

        startTransition(async () => {
            try {
                const result = await createInvoice(payload);

                if (result && "error" in result) {
                    // 1. Zod objelerini temiz bir kullanıcı metnine çevir (JSON Soup'tan kurtul)
                    let errMsg = "Lütfen formdaki eksik alanları kontrol edin.";

                    if (typeof result.error === "string") {
                        errMsg = result.error;
                    } else if (typeof result.error === "object" && result.error !== null) {
                        // Zod 'fieldErrors' objesinden ilk anlamlı hatayı çek
                        const errorValues = Object.values(result.error).flat();
                        if (errorValues.length > 0 && typeof errorValues[0] === "string") {
                            errMsg = errorValues[0];
                        }
                    }

                    // 2. Next.js Dev Overlay tetiklenmemesi için error YERİNE warn kullan!
                    console.warn("🟡 VALIDATION WARNING:", result.error);

                    // 3. Kullanıcıya şık ve anlaşılır bir toast göster
                    toast.error("Kayıt Başarısız!", {
                        description: errMsg,
                        duration: 5000,
                        position: "top-right",
                    });
                } else if (result && "success" in result) {
                    toast.success("Tedarikçi bakiyesi güncellendi ve fatura kaydedildi");
                    router.push("/invoices");
                }
            } catch (err: unknown) {
                // Unexpected JS / network exception
                console.error("🔴 UNEXPECTED SUBMIT ERROR:", err);

                let errMsg = "Bilinmeyen bir ağ hatası oluştu.";
                if (err instanceof Error) {
                    errMsg = err.message;
                }

                toast.error("Beklenmeyen Hata", {
                    description: errMsg,
                    duration: 8000,
                    position: "bottom-right",
                });
            } finally {
                setIsSubmitting(false);
            }
        });
    };
    const onSubmitHandler = onSubmit; // Preserving reference point if necessary


    return (
        <Form {...form}>
            <form onSubmit={onSubmit} className="w-full relative">

                {/* --- LAYOUT WRAPPER (İzole Stil Katmanı) --- */}
                <div className="w-full max-w-[1920px] mx-auto space-y-6">

                    {/* --- HEADER --- */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="space-y-1">
                            <h2 className="text-3xl font-bold tracking-tight">Yeni Fatura</h2>
                            <p className="text-muted-foreground text-sm">
                                Tedarikçiniz için yeni bir satış faturai hazırlayın.
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <Button
                                variant="outline"
                                size="lg"
                                type="button"
                                onClick={() => router.back()}
                                disabled={isSubmitting}
                                className="h-11"
                            >
                                İptal
                            </Button>

                            <Button type="submit" size="lg" disabled={isSubmitting || fields.length === 0} className="h-11">
                                <Save className="w-4 h-4 mr-2" />
                                {isSubmitting ? "Kaydediliyor..." : "Alış Faturası Oluştur"}
                            </Button>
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
                                            <CardTitle className="text-lg font-semibold">Tedarikçi ve Fatura Bilgileri</CardTitle>
                                        </div>
                                        <div className="flex items-center gap-1 rounded-lg border bg-muted/40 p-1">
                                            <Button
                                                type="button"
                                                variant={customerMode === "existing" ? "default" : "ghost"}
                                                className="h-9 px-3 text-sm gap-1.5"
                                                onClick={() => setCustomerMode("existing")}
                                            >
                                                <UserCheck className="w-4 h-4" /> Kayıtlı Tedarikçi
                                            </Button>
                                            <Button
                                                type="button"
                                                variant={customerMode === "new" ? "default" : "ghost"}
                                                className="h-9 px-3 text-sm gap-1.5"
                                                onClick={() => setCustomerMode("new")}
                                            >
                                                <UserPlus className="w-4 h-4" /> Yeni Tedarikçi Oluştur
                                            </Button>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-8 space-y-8">

                                    {/* 1. SATIR: FATURA BAŞLIĞI ve FATURA NO (2 Kolon) */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="md:col-span-2 space-y-2">
                                            <Label htmlFor="title" className="flex items-center gap-2">
                                                <Pencil className="w-4 h-4 text-muted-foreground" />
                                                Fatura Başlığı / Açıklama
                                            </Label>
                                            <Input id="title" {...form.register("title")} placeholder="Örn: Ofis Tadilat Projesi" className="h-11" />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="invoiceNumber" className="flex items-center gap-2">
                                                <FileSignature className="w-4 h-4 text-muted-foreground" />
                                                Fatura No
                                            </Label>
                                            <Input
                                                id="invoiceNumber"
                                                value={invoiceNumber}
                                                onChange={(e) => setInvoiceNumber(e.target.value)}
                                                placeholder="Varsa tedarikçi fatura numarasını girin, yoksa boş bırakın"
                                                className="h-11 font-mono text-sm"
                                            />
                                        </div>
                                    </div>

                                    {/* ÜST FORM: MÜŞTERİ VE TARİHLER (KUSURSUZ 4'LÜ GRID) */}
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-4">

                                        {/* MÜŞTERİ INPUTU (Mevcut ise 2, Yeni ise 4 Kolon Kaplar) */}
                                        <div className={cn("transition-all duration-300", customerMode === "new" ? "md:col-span-4" : "md:col-span-2")}>
                                            <Tabs value={customerMode} onValueChange={(v) => setCustomerMode(v as any)} className="w-full">


                                                <TabsContent value="existing" className="mt-0">
                                                    <div className="space-y-2">
                                                        <Label className="flex items-center gap-2">
                                                            <User className="w-4 h-4 text-muted-foreground" />
                                                            Tedarikçi
                                                        </Label>
                                                        <div className="relative">
                                                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none z-10" />
                                                            <div className="relative">
                                                                <Input
                                                                    value={contactId ? contacts.find((c) => c.id === contactId)?.name : customerQuery}
                                                                    onChange={(e) => {
                                                                        setCustomerQuery(e.target.value);
                                                                        setContactId("");
                                                                        setOpenCustomer(true);
                                                                    }}
                                                                    onFocus={() => setOpenCustomer(true)}
                                                                    onBlur={() => setTimeout(() => setOpenCustomer(false), 200)}
                                                                    placeholder="Tedarikçi veya vergi no ara..."
                                                                    className={cn("w-full pl-10 h-11 text-base", !contactId && "text-muted-foreground")}
                                                                    autoComplete="off"
                                                                />
                                                                {openCustomer && (
                                                                    <div className="absolute top-full left-0 w-full mt-1 bg-popover text-popover-foreground rounded-md border shadow-md z-[100] max-h-[300px] overflow-y-auto">
                                                                        <Command shouldFilter={false}>
                                                                            <CommandList>
                                                                                <CommandEmpty className="py-2 text-center text-xs text-muted-foreground">Tedarikçi bulunamadı.</CommandEmpty>
                                                                                <CommandGroup>
                                                                                    {contacts.filter(c => {
                                                                                        if (!customerQuery) return true;
                                                                                        const queryLower = customerQuery.toLocaleLowerCase('tr-TR');
                                                                                        const nameLower = c.name.toLocaleLowerCase('tr-TR');
                                                                                        const taxMatches = c.taxNumber?.includes(customerQuery);
                                                                                        return nameLower.includes(queryLower) || taxMatches;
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
                                                                                                {contact.email && (<span className="text-xs text-muted-foreground pl-6">{contact.email}</span>)}
                                                                                            </div>
                                                                                            <div className="flex flex-col items-end gap-0.5 text-xs text-muted-foreground">{contact.taxNumber && (<span className="bg-muted px-1.5 py-0.5 rounded-sm font-mono">VKN: {contact.taxNumber}</span>)}{contact.city && (<span>{contact.city} / {contact.district || "-"}</span>)}</div>
                                                                                        </CommandItem>
                                                                                    ))}
                                                                                </CommandGroup>
                                                                            </CommandList>
                                                                        </Command>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </TabsContent>

                                                <TabsContent value="new" className="mt-0">
                                                    <div className="space-y-4 border rounded-lg p-4 bg-muted/5">
                                                        {/* 1. SATIR: UNVAN (Tam Genişlik) */}
                                                        <div className="space-y-2">
                                                            <Label htmlFor="newCustomerName" className="flex items-center gap-2"><Building2 className="w-4 h-4 text-muted-foreground" />Firma/Kişi Unvanı</Label>
                                                            <Input id="newCustomerName" value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} placeholder="Örn: ABC Tekstil A.Ş." className="h-11" required={customerMode === "new"} />
                                                        </div>

                                                        {/* 2. SATIR: ADRES (Tam Genişlik - Textarea) */}
                                                        <div className="space-y-2">
                                                            <Label htmlFor="newCustomerAddress" className="flex items-center gap-2"><MapPin className="w-4 h-4 text-muted-foreground" />Adres</Label>
                                                            <Textarea id="newCustomerAddress" value={newCustomerAddress} onChange={(e) => setNewCustomerAddress(e.target.value)} placeholder="Açık fatura adresi giriniz..." className="min-h-[72px] resize-none bg-background" />
                                                        </div>

                                                        {/* 3. SATIR: İL ve İLÇE */}
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="newCustomerCity" className="flex items-center gap-2"><Map className="w-4 h-4 text-muted-foreground" />İl</Label>
                                                                <Input id="newCustomerCity" value={newCustomerCity} onChange={(e) => setNewCustomerCity(e.target.value)} placeholder="Örn: İstanbul" className="h-10" />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="newCustomerDistrict" className="flex items-center gap-2"><MapPinned className="w-4 h-4 text-muted-foreground" />İlçe</Label>
                                                                <Input id="newCustomerDistrict" value={newCustomerDistrict} onChange={(e) => setNewCustomerDistrict(e.target.value)} placeholder="Örn: Şişli" className="h-10" />
                                                            </div>
                                                        </div>

                                                        {/* 4. SATIR: E-POSTA ve TELEFON */}
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="newCustomerEmail" className="flex items-center gap-2"><Mail className="w-4 h-4 text-muted-foreground" />E-Posta</Label>
                                                                <Input id="newCustomerEmail" type="email" value={newCustomerEmail} onChange={(e) => setNewCustomerEmail(e.target.value)} placeholder="ornek@sirket.com" className="h-10" />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="newCustomerPhone" className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" />Telefon</Label>
                                                                <Input id="newCustomerPhone" value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} placeholder="+90 555 123 4567" className="h-10" />
                                                            </div>
                                                        </div>

                                                        {/* 5. SATIR: VERGİ NO ve VERGİ DAİRESİ */}
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="newCustomerTaxNumber" className="flex items-center gap-2"><IdCard className="w-4 h-4 text-muted-foreground" />Vergi No / TC No</Label>
                                                                <Input id="newCustomerTaxNumber" value={newCustomerTaxNumber} onChange={(e) => setNewCustomerTaxNumber(e.target.value)} placeholder="1234567890" className="h-10 font-mono" />
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="newCustomerTaxOffice" className="flex items-center gap-2"><Landmark className="w-4 h-4 text-muted-foreground" />Vergi Dairesi</Label>
                                                                <Input id="newCustomerTaxOffice" value={newCustomerTaxOffice} onChange={(e) => setNewCustomerTaxOffice(e.target.value)} placeholder="Örn: Şişli V.D." className="h-10" />
                                                            </div>
                                                        </div>

                                                        {/* 6. SATIR: DÖVİZ CİNSİ */}
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            <div className="space-y-2">
                                                                <Label htmlFor="newCustomerCurrency" className="flex items-center gap-2"><Coins className="w-4 h-4 text-muted-foreground" />Cari Döviz Cinsi</Label>
                                                                <Select value={currency} onValueChange={setCurrency}>
                                                                    <SelectTrigger id="newCustomerCurrency" className="h-10"><SelectValue /></SelectTrigger>
                                                                    <SelectContent>
                                                                        <SelectItem value="TRY">₺ - Türk Lirası</SelectItem>
                                                                        <SelectItem value="USD">$ - Amerikan Doları</SelectItem>
                                                                        <SelectItem value="EUR">€ - Euro</SelectItem>
                                                                        <SelectItem value="GBP">£ - İngiliz Sterlini</SelectItem>
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </TabsContent>
                                            </Tabs>
                                        </div>

                                        {/* DÜZENLEME TARİHİ (Mevcut ise 1, Yeni ise 2 Kolon Kaplar) */}
                                        <div className={cn("space-y-2 animate-in fade-in", customerMode === "new" ? "md:col-span-2" : "md:col-span-1")}>
                                            <Label className="flex items-center gap-2">
                                                <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                                                Düzenleme Tarihi
                                            </Label>
                                            <DatePickerWheel className="h-11 bg-background" value={issueDate} onChange={(date) => date && setIssueDate(date)} placeholder="Tarih seçiniz" />
                                        </div>

                                        {/* ÖDEME PLANI / VADE (Mevcut ise 1, Yeni ise 2 Kolon Kaplar) */}
                                        <div className={cn("space-y-2 animate-in fade-in", customerMode === "new" ? "md:col-span-2" : "md:col-span-1")}>
                                            <Label className="flex items-center gap-2">
                                                <CalendarClock className="w-4 h-4 text-muted-foreground" />
                                                Vade Tarihi
                                            </Label>

                                            {/* EĞER ÖZEL TARİH SEÇİLDİYSE KENDİ TAKVİMİMİZİ (DatePickerWheel) GÖSTER */}
                                            {paymentTerms === "custom" ? (
                                                <div className="flex items-center gap-2 animate-in fade-in zoom-in-95">
                                                    <div className="flex-1">
                                                        <DatePickerWheel
                                                            className="h-11 bg-background w-full"
                                                            value={customDueDate}
                                                            onChange={(date) => { if (date) setCustomDueDate(date); }}
                                                            placeholder="Tarih seçin"
                                                        />
                                                    </div>
                                                    {/* İPTAL BUTONU: Tekrar Select'e dönmek için */}
                                                    <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive border border-input" onClick={() => { setPaymentTerms("0"); setCustomDueDate(undefined); }}>
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            ) : (
                                                /* STANDART SELECT KUTUSU */
                                                <Select value={paymentTerms} onValueChange={setPaymentTerms} disabled={watchedPaymentStatus === "PAID"}>
                                                    <SelectTrigger className="h-11 bg-background disabled:opacity-50"><SelectValue placeholder="Vade Seçiniz" /></SelectTrigger>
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

                                    {/* FİYAT, PARA BİRİMİ, STOK VE TAHSİLAT (KUSURSUZ 4'LÜ GRID) */}
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="priceList" className="flex items-center gap-2">
                                                <Tags className="w-4 h-4 text-muted-foreground" />
                                                İskonto Listeleri
                                            </Label>
                                            <PriceDiscountPanel
                                                priceLists={priceLists}
                                                selectedPriceListId={priceListId}
                                                onPriceListChange={handlePriceListChange}
                                                discountPresets={discountPresets}
                                                selectedDiscountPresetId={selectedDiscountPresetId}
                                                onDiscountPresetApply={applyDiscountToAll}
                                                contactId={contactId || null}
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="currency" className="flex items-center gap-2">
                                                <Coins className="w-4 h-4 text-muted-foreground" />
                                                Para Birimi
                                            </Label>
                                            <Select value={currency || "TRY"} defaultValue="TRY" onValueChange={setCurrency}>
                                                <SelectTrigger className="h-11 bg-background border-input"><SelectValue placeholder="₺ - Türk Lirası" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="TRY">₺ - Türk Lirası</SelectItem>
                                                    <SelectItem value="USD">$ - Dolar</SelectItem>
                                                    <SelectItem value="EUR">€ - Euro</SelectItem>
                                                    <SelectItem value="GBP">£ - Sterlin</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        {/* ANA STOK ÇIKIŞI DROPDOWN'I */}
                                        <div className="space-y-2">
                                            <Label className="flex items-center gap-2">
                                                <Truck className="w-4 h-4 text-muted-foreground" />
                                                Stok Girişi
                                            </Label>
                                            <Select
                                                value={stockMovement ?? "FULL"}
                                                onValueChange={(val: "FULL" | "NONE" | "PARTIAL") => {
                                                    form.setValue("stockMovement", val);
                                                    const currentItems = (form.getValues("items") || []) as any[];

                                                    if (val === "NONE") {
                                                        // NONE seçilirse hepsini depo bilgisini temizle (stok girmeyecek)
                                                        currentItems.forEach((_, idx) => form.setValue(`items.${idx}.warehouseId`, ""));
                                                    }
                                                    else if (val === "FULL") {
                                                        // FULL seçilirse, satırlarda boş olanları kullanıcı dolduracak (superRefine zorlayacak)
                                                    }
                                                    // PARTIAL seçilirse HİÇBİR ŞEY YAPMA! Kullanıcının satırlarda özgürce seçim yapmasına izin ver.
                                                }}
                                            >
                                                <SelectTrigger className="w-full shadow-none focus:ring-1 bg-background h-10"><SelectValue placeholder="Seçiniz..." /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="FULL">Stok Girişi Yapılsın</SelectItem>
                                                    <SelectItem value="NONE">Stok Girişi Yapılmasın</SelectItem>
                                                    <SelectItem value="PARTIAL">Stok Girişi Kısmi Yapılsın</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="space-y-2">
                                            <Label className="flex items-center gap-2">
                                                <Banknote className="w-4 h-4 text-muted-foreground" />
                                                Ödeme Durumu
                                            </Label>
                                            <Select
                                                value={form.watch("paymentStatus")}
                                                onValueChange={(val: "UNPAID" | "PAID") => {
                                                    form.setValue("paymentStatus", val);
                                                    if (val === "UNPAID") {
                                                        form.setValue("accountId", "");
                                                        form.setValue("collectionDate", undefined);
                                                        form.setValue("paymentDescription", "");
                                                    }
                                                }}
                                            >
                                                <SelectTrigger className="h-11 w-full bg-background border-input"><SelectValue placeholder="Seçim yapınız" /></SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="UNPAID">Ödeme Yapılacak</SelectItem>
                                                    <SelectItem value="PAID">Ödeme Yapıldı</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* TAHSİL EDİLDİ DETAY ALANI (KUSURSUZ 5 KOLONLU MİMARİ) */}
                                    {form.watch("paymentStatus") === "PAID" && (
                                        <div className="grid grid-cols-1 xl:grid-cols-5 gap-4 mt-4 p-4 bg-muted/10 rounded-lg border border-dashed animate-in fade-in items-end">

                                            {/* EFSANEVİ BİLGİ KUTUSU (2 Kolon Kaplar, Yüksekliği inputlarla dengelenir) */}
                                            <div className="xl:col-span-2 flex items-center gap-4 px-4 py-3 bg-background/50 rounded-md border border-dashed border-emerald-500/30 h-full">
                                                <div className="h-10 w-10 shrink-0 rounded-full bg-emerald-500/10 flex items-center justify-center">
                                                    <Wallet className="h-5 w-5 text-emerald-600" />
                                                </div>
                                                <div>
                                                    <h4 className="text-sm font-semibold text-foreground leading-none mb-1.5">Ödeme İşlemi Aktif</h4>
                                                    <p className="text-xs text-muted-foreground leading-tight">
                                                        Seçtiğiniz kasa/banka hesabından fatura tutarı kadar <strong className="font-medium text-foreground">otomatik bakiye çıkışı</strong> yapılacaktır.
                                                    </p>
                                                </div>
                                            </div>

                                            {/* 1. KUTU: TAHSİLAT HESABI (1 Kolon) */}
                                            <div className="flex flex-col gap-1.5 w-full">
                                                <Label className="text-xs font-medium text-muted-foreground">Ödeme Hesabı</Label>
                                                <Select value={form.watch("accountId") || ""} onValueChange={(val) => form.setValue("accountId", val)}>
                                                    <SelectTrigger className="w-full h-9 bg-background border-input">
                                                        <SelectValue placeholder="Banka/Kasa Seçiniz" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {accounts?.map((acc: any) => (
                                                            <SelectItem key={acc.id} value={acc.id}>{acc.name}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            {/* 2. KUTU: TAHSİLAT TARİHİ (1 Kolon) */}
                                            <div className="flex flex-col gap-1.5 w-full">
                                                <Label className="text-xs font-medium text-muted-foreground">Ödeme Tarihi</Label>
                                                <DatePickerWheel
                                                    className="w-full h-9 bg-background border-input"
                                                    value={form.watch("collectionDate")}
                                                    onChange={(date) => date && form.setValue("collectionDate", date)}
                                                    placeholder="Tarih seçin"
                                                />
                                            </div>

                                            {/* 🚀 YENİ KUTU: TAHSİLAT AÇIKLAMASI (1 Kolon) */}
                                            <div className="flex flex-col gap-1.5 w-full">
                                                <Label className="text-xs font-medium text-muted-foreground">Ödeme Açıklaması</Label>
                                                <Input
                                                    {...form.register("paymentDescription")}
                                                    placeholder="Örn: Havale, Nakit, Mahsup..."
                                                    className="w-full h-9 text-sm"
                                                    maxLength={100}
                                                />
                                            </div>

                                        </div>
                                    )}

                                    <div className="my-6 border-b border-border" />

                                    {/* EK BİLGİLER BÖLÜMÜ (BUTONLAR SOLDA, PANELLER SAĞDA) */}
                                    <div className="flex flex-col md:flex-row gap-6 mt-6 items-start">

                                        {/* SOL SÜTUN: Butonlar (h-[88px] ile kilitlendi) */}
                                        <div className="flex flex-col justify-between w-full md:w-[200px] shrink-0 h-[88px]">
                                            <Button type="button" variant="outline" size="sm" className={`h-8 justify-start transition-all ${showEInvoice ? "border-primary bg-primary/10 text-primary pointer-events-none" : "border-dashed text-muted-foreground bg-transparent"}`} onClick={() => setShowEInvoice(true)}>
                                                {showEInvoice ? <Check className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                                                e-Fatura Bilgileri
                                            </Button>

                                            <Button type="button" variant="outline" size="sm" className={`h-8 justify-start transition-all ${showOrder ? "border-primary bg-primary/10 text-primary pointer-events-none" : "border-dashed text-muted-foreground bg-transparent"}`} onClick={() => setShowOrder(true)}>
                                                {showOrder ? <Check className="h-4 w-4 mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
                                                Sipariş Bilgileri
                                            </Button>
                                        </div>

                                        {/* SAĞ SÜTUN: Açılan Paneller ve Info Kutusu */}
                                        <div className="flex-1 flex flex-row gap-4 h-[88px]">
                                            {/* 🚀 EFSANEVİ YATAY EMPTY STATE (h-[88px]) */}
                                            {(!showEInvoice && !showOrder) && (
                                                <div className="flex-1 flex items-center px-6 border-2 border-dashed rounded-lg bg-muted/5 h-[88px] animate-in fade-in duration-300">
                                                    <div className="h-10 w-10 shrink-0 rounded-full bg-primary/10 flex items-center justify-center mr-4">
                                                        <FileText className="h-5 w-5 text-primary" />
                                                    </div>
                                                    <div>
                                                        <h3 className="text-sm font-semibold text-foreground leading-none mb-1.5">Ek Bilgiler Alanı</h3>
                                                        <p className="text-xs text-muted-foreground max-w-[500px] leading-tight">
                                                            Sol taraftaki butonları kullanarak faturanıza ait <strong className="font-medium text-foreground">e-Fatura</strong> ve <strong className="font-medium text-foreground">sipariş</strong> numaralarını bu alana ekleyebilirsiniz.
                                                        </p>
                                                    </div>
                                                </div>
                                            )}

                                            {/* E-FATURA PANELİ (h-[88px]) */}
                                            {showEInvoice && (
                                                <div className="flex-1 relative px-4 py-3 rounded-lg border bg-muted/10 h-[88px] animate-in fade-in zoom-in-95">
                                                    <Button type="button" variant="ghost" size="icon" className="absolute top-1.5 right-1.5 h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => { setShowEInvoice(false); form.setValue("eInvoiceSeries", ""); form.setValue("eInvoiceSequence", ""); }}>
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                    <div className="grid grid-cols-2 gap-4 pr-6 h-full items-end pb-0.5">
                                                        <div className="space-y-1.5">
                                                            <Label className="text-xs text-muted-foreground">e-Fatura Seri No</Label>
                                                            <Input {...form.register("eInvoiceSeries")} placeholder="Örn: GIB" maxLength={3} className="uppercase h-8 text-sm" />
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            <Label className="text-xs text-muted-foreground">e-Fatura Sıra No</Label>
                                                            <Input {...form.register("eInvoiceSequence")} placeholder="Örn: 2024000000001" maxLength={13} className="h-8 text-sm" />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {/* SİPARİŞ PANELİ (h-[88px]) */}
                                            {showOrder && (
                                                <div className="flex-1 relative px-4 py-3 rounded-lg border bg-muted/10 h-[88px] animate-in fade-in zoom-in-95">
                                                    <Button type="button" variant="ghost" size="icon" className="absolute top-1.5 right-1.5 h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => { setShowOrder(false); form.setValue("orderNo", ""); form.setValue("orderDate", undefined as any); }}>
                                                        <X className="h-4 w-4" />
                                                    </Button>
                                                    <div className="grid grid-cols-2 gap-4 pr-6 h-full items-end pb-0.5">
                                                        <div className="space-y-1.5">
                                                            <Label className="text-xs text-muted-foreground flex items-center gap-2">
                                                                <Receipt className="w-3 h-3 text-muted-foreground" />
                                                                Sipariş No
                                                            </Label>
                                                            <Input {...form.register("orderNo")} placeholder="Sipariş Numarası" className="h-8 text-sm" />
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            <Label className="text-xs text-muted-foreground flex items-center gap-2">
                                                                <CalendarClock className="w-3 h-3 text-muted-foreground" />
                                                                Sipariş Tarihi
                                                            </Label>
                                                            <DatePickerWheel
                                                                className="h-8 border-input bg-background"
                                                                value={form.watch("orderDate") || undefined}
                                                                onChange={(date) => form.setValue("orderDate", date)}
                                                                placeholder="Tarih seçiniz"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>


                                </CardContent>
                            </Card>

                            {/* --- ITEMS CARD (Kalemler) --- */}
                            <Card className="border shadow-sm">
                                <CardHeader className="border-b bg-muted/30 pb-4">
                                    <div className="flex items-center gap-2">
                                        <Package className="w-5 h-5 text-primary" />
                                        <CardTitle className="text-lg font-semibold">Fatura Kalemleri</CardTitle>
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0">
                                    <div className="">
                                        <div className="min-w-[800px]">

                                            {/* Header */}
                                            {((_hasDisc1: boolean, _hasDisc2: boolean, _hasDisc3: boolean) => (
                                                <div className="flex w-full items-center gap-2 pl-6 pr-3 py-3 bg-muted/20 text-xs font-medium text-muted-foreground border-b border-border/50 overflow-visible transition-all duration-300">
                                                    <div className="flex-1 min-w-[150px] text-left font-semibold">Ürün / Hizmet</div>
                                                    {stockMovement !== "NONE" && (
                                                        <div className="w-[110px] shrink-0 text-left font-semibold px-2">Depo</div>
                                                    )}
                                                    <div className="w-[70px] shrink-0 text-center font-semibold">Miktar</div>
                                                    <div className="w-[80px] shrink-0 text-center font-semibold">Birim</div>
                                                    <div className="w-[90px] shrink-0 text-center font-semibold">Birim Fiyat</div>
                                                    {_hasDisc1 && <div className="w-[70px] shrink-0 text-center font-semibold text-blue-500/80">1. İskonto</div>}
                                                    {_hasDisc2 && <div className="w-[70px] shrink-0 text-center font-semibold text-blue-500/80">2. İskonto</div>}
                                                    {_hasDisc3 && <div className="w-[70px] shrink-0 text-center font-semibold text-blue-500/80">3. İskonto</div>}
                                                    <div className="w-[76px] shrink-0 text-center font-semibold">KDV (%)</div>
                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <div className="w-[100px] text-right font-semibold">Toplam</div>
                                                        <div className="w-[76px] text-center">İşlem</div>
                                                    </div>
                                                </div>
                                            ))(
                                                watchedItems.some(it => parseFloat((it.discount1 ?? 0).toString()) > 0),
                                                watchedItems.some(it => parseFloat((it.discount2 ?? 0).toString()) > 0),
                                                watchedItems.some(it => parseFloat((it.discount3 ?? 0).toString()) > 0)
                                            )}
                                            {/* Rows */}
                                            <div className="divide-y divide-border/20">
                                                {(() => {
                                                    const hasDisc1 = watchedItems.some(it => parseFloat((it.discount1 ?? 0).toString()) > 0);
                                                    const hasDisc2 = watchedItems.some(it => parseFloat((it.discount2 ?? 0).toString()) > 0);
                                                    const hasDisc3 = watchedItems.some(it => parseFloat((it.discount3 ?? 0).toString()) > 0);
                                                    const isStockMovementEnabled = stockMovement !== "NONE";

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
                                                            <div key={field.id} className="pl-6 pr-3 py-3 hover:bg-muted/10 transition-colors group">
                                                                {/* Main Row */}
                                                                <div className="flex w-full items-center gap-2 overflow-visible transition-all duration-300">
                                                                    {/* Product Search */}
                                                                    <div className="flex-1 min-w-[150px]">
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
                                                                                                {products.filter((product: any) => {
                                                                                                    const searchTerm = item.productName || "";
                                                                                                    if (!searchTerm) return true;
                                                                                                    const searchLower = searchTerm.toLocaleLowerCase('tr-TR');
                                                                                                    const productNameLower = product.name.toLocaleLowerCase('tr-TR');
                                                                                                    return productNameLower.includes(searchLower);
                                                                                                }).map((product: any) => (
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
                                                                    {/* 1. DEPO KAPSAYICISI (Sadece NONE DEĞİLSE görünür) */}
                                                                    {stockMovement !== "NONE" && (
                                                                        <div className="w-[110px] shrink-0">
                                                                            <Select value={item.warehouseId || ""} onValueChange={(val) => {
                                                                                // 'NO_ENTRY' is a Radix UI dummy value for the 'Stok Girişsiz' placeholder.
                                                                                // Sanitize it to null immediately so it never enters the data model.
                                                                                const sanitized = val === "NO_ENTRY" ? null : val;
                                                                                updateItem(index, "warehouseId", sanitized);
                                                                                if (!sanitized) form.setValue("stockMovement", "PARTIAL");
                                                                            }}>
                                                                                {/* 1. TRIGGER KISMINDA TRUNCATE (Seçili değer kutuya sığmazsa ... olur) */}
                                                                                <SelectTrigger className="h-9 w-full shadow-none text-xs overflow-hidden">
                                                                                    <div className="truncate w-full text-left">
                                                                                        <SelectValue placeholder="Depo Seçiniz" />
                                                                                    </div>
                                                                                </SelectTrigger>

                                                                                {/* 2. LİSTE KISMINDA TRUNCATE (Açılan listedeki uzun isimler ... olur) */}
                                                                                <SelectContent className="max-w-[200px]"> {/* Liste çok uzamasın diye max-width */}

                                                                                    {stockMovement === "PARTIAL" && (
                                                                                        <SelectItem value="NO_ENTRY">
                                                                                            <span className="truncate block">Stok Girişsiz (Hizmet/Bekleyen)</span>
                                                                                        </SelectItem>
                                                                                    )}

                                                                                    {warehouses.map((w: any) => (
                                                                                        <SelectItem key={w.id} value={w.id} title={w.name}>
                                                                                            {/* title özelliği sayesinde fareyle üzerine gelince uzun ismin tamamı okunabilir */}
                                                                                            <span className="truncate block">{w.name}</span>
                                                                                        </SelectItem>
                                                                                    ))}

                                                                                </SelectContent>
                                                                            </Select>
                                                                        </div>
                                                                    )}
                                                                    {/* Quantity */}
                                                                    <div className="w-[70px] shrink-0"><Input type="number" min="0" step="any" className="h-9 text-center shadow-none focus-visible:ring-1 text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" value={item.quantity ?? ""} onChange={(e) => updateItem(index, "quantity", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} /></div>

                                                                    {/* Unit */}
                                                                    <div className="w-[80px] shrink-0">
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
                                                                    <div className="w-[90px] shrink-0">
                                                                        <Input type="number" min="0" step="0.01" className="h-9 text-center shadow-none focus-visible:ring-1 font-medium text-foreground text-sm [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" value={item.unitPrice ?? ""} onChange={(e) => updateItem(index, "unitPrice", e.target.value === "" ? "" : Math.max(0, Number(e.target.value)))} />
                                                                    </div>
                                                                    {/* Dynamic Discount Display Cells */}
                                                                    {hasDisc1 && (
                                                                        <div className="w-[70px] shrink-0">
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
                                                                        <div className="w-[70px] shrink-0">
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
                                                                        <div className="w-[70px] shrink-0">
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
                                                                    <div className="w-[76px] shrink-0">
                                                                        <Select value={(item.taxRate ?? 0).toString()} onValueChange={(value) => updateItem(index, "taxRate", Number(value))}>
                                                                            <SelectTrigger className="h-9 shadow-none focus:ring-1 text-muted-foreground text-sm"><SelectValue /></SelectTrigger>
                                                                            <SelectContent><SelectItem value="0">%0</SelectItem><SelectItem value="1">%1</SelectItem><SelectItem value="8">%8</SelectItem><SelectItem value="10">%10</SelectItem><SelectItem value="20">%20</SelectItem></SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                    {/* Aksiyon Grubu (Toplam ve Butonlar) */}
                                                                    <div className="flex items-center gap-2 shrink-0">
                                                                        {/* Total */}
                                                                        <div className="w-[100px]">
                                                                            <Input
                                                                                readOnly
                                                                                value={lineTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                                                                className="h-9 text-right bg-muted/50 font-semibold text-sm cursor-default focus-visible:ring-0 shadow-none border-input tabular-nums"
                                                                            />
                                                                        </div>
                                                                        {/* Action Buttons */}
                                                                        <div className="flex items-center justify-center h-9 gap-1 w-[76px]">
                                                                            {/* COMMAND CENTER DROPDOWN */}
                                                                            <DropdownMenu>
                                                                                <DropdownMenuTrigger asChild>
                                                                                    <Button
                                                                                        type="button"
                                                                                        variant="ghost"
                                                                                        size="icon"
                                                                                        className="h-9 w-9 text-primary hover:bg-primary/10 opacity-0 group-hover:opacity-100 transition-all"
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
                                                                            <Button type="button" variant="ghost" size="icon" className="h-9 w-9 p-0 text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-red-500 hover:bg-red-50 transition-all" onClick={() => removeItem(index)} disabled={fields.length === 1}>
                                                                                <Trash2 className="size-4" />
                                                                            </Button>
                                                                        </div>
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
                                                })()
                                                }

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
                                        <Label htmlFor="notes">Tedarikçi Notları</Label>
                                        <Textarea id="notes" {...form.register("notes")} placeholder="Fatura hakkında notlar..." className="min-h-[120px] resize-none bg-background" />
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

                                            {/* 2. TOPLAM İSKONTO (Sadece indirim varsa görünür) */}
                                            {totals.discountTotal > 0 && (
                                                <div className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1">
                                                    <span className="text-muted-foreground">Toplam İskonto</span>
                                                    <span className="text-destructive font-mono font-medium">
                                                        -{getCurrencySymbol(currency)}{totals.discountTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* YENİ: ARA TOPLAM İNDİRİMİ */}
                                            {showGeneralDiscount && (
                                                <div className="flex justify-between items-center group animate-in fade-in slide-in-from-top-1 bg-muted/30 p-1.5 rounded-md mt-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <Button type="button" onClick={() => { setShowGeneralDiscount(false); form.setValue("generalDiscount", ""); }} variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive"><X className="h-3 w-3" /></Button>
                                                        <span className="text-sm text-muted-foreground font-medium">Ara Toplam İnd.</span>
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

                                            {/* 3. BRÜT TOPLAM (KDV Matrahı) */}
                                            {(totals.discountTotal > 0 || totals.generalDiscountAmount > 0 || (showWithholding && withholdingRate !== "" && withholdingRate > 0)) && (
                                                <div className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1">
                                                    <span className="font-medium text-foreground">Brüt Toplam</span>
                                                    <span className="font-mono font-medium">
                                                        {getCurrencySymbol(currency)}{totals.netTaxBase.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                                    </span>
                                                </div>
                                            )}

                                            {/* 4. KDV TOPLAM + TEVKİFAT DROPDOWN MENÜSÜ */}
                                            <div className="flex justify-between items-center text-sm mt-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-muted-foreground">Toplam KDV</span>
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

                                            {/* 4b. TOPLAM ÖTV (sadece > 0 ise görünür) */}
                                            {totals.otvTotal > 0 && (
                                                <div className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1">
                                                    <span className="text-muted-foreground">Toplam ÖTV</span>
                                                    <span className="font-mono">{getCurrencySymbol(currency)}{totals.otvTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            )}

                                            {/* 4c. TOPLAM ÖİV (sadece > 0 ise görünür) */}
                                            {totals.oivTotal > 0 && (
                                                <div className="flex justify-between items-center text-sm animate-in fade-in slide-in-from-top-1">
                                                    <span className="text-muted-foreground">Toplam ÖİV</span>
                                                    <span className="font-mono">{getCurrencySymbol(currency)}{totals.oivTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                </div>
                                            )}

                                            {/* TEVKİFAT GÖSTER\u0130M SATIRI (Seçilmişse görünür) */}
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
                            {customerMode === "new" && (
                                <Card className="bg-muted/30 border-dashed">
                                    <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-4">
                                        <div className="size-16 rounded-full bg-primary/10 flex items-center justify-center">
                                            <UserPlus className="size-8 text-primary" />
                                        </div>
                                        <div className="space-y-2">
                                            <h3 className="font-semibold text-lg">Yeni Tedarikçi Kaydı</h3>
                                            <p className="text-sm text-muted-foreground">Girmekte olduğunuz bilgilerle yeni bir cari kart oluşturulacak ve fatura bu cariye bağlanacaktır.</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            {customerMode === "existing" && !contactId && (
                                <Card className="bg-muted/30 border-dashed">
                                    <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-4">
                                        <div className="size-16 rounded-full bg-muted flex items-center justify-center">
                                            <User className="size-8 text-muted-foreground" />
                                        </div>
                                        <div className="space-y-2">
                                            <h3 className="font-semibold text-lg">Tedarikçi Seçilmedi</h3>
                                            <p className="text-sm text-muted-foreground">Lütfen soldan müşteri seçiniz.</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                            {customerMode === "existing" && contactId && (() => {
                                const contact = contacts.find((c) => c.id === contactId);
                                if (!contact) return null;
                                return (
                                    <>
                                        <Card className="border shadow-sm overflow-hidden">
                                            <div className="bg-muted/30 p-4 border-b">
                                                <h3 className="font-semibold flex items-center gap-2"><UserCheck className="size-4 text-primary" />Tedarikçi Kartı</h3>
                                            </div>
                                            <CardContent className="p-6 space-y-4">
                                                <div className="text-xl font-bold text-primary">{contact.name}</div>
                                                {contact.taxNumber && <span className="inline-flex items-center px-2 py-1 rounded-md bg-muted text-xs font-mono text-muted-foreground">VKN: {contact.taxNumber}</span>}
                                                {contact.email && <div className="flex items-center gap-2 text-sm"><Mail className="size-4 text-muted-foreground" />{contact.email}</div>}
                                                {contact.phone && <div className="flex items-center gap-2 text-sm"><Phone className="size-4 text-muted-foreground" />{contact.phone}</div>}
                                                {(contact.address || contact.city) && <div className="flex items-start gap-2 text-sm text-muted-foreground"><MapPin className="size-4 mt-0.5 shrink-0" /><span>{contact.address}{contact.address && contact.city && <br />}{contact.district && `${contact.district} / `}{contact.city}</span></div>}

                                                {/* MÜŞTERİ KARTI İÇİ: DİNAMİK BAKİYE GÖSTERGESİ (Alt Kısım) */}
                                                <div className="mt-5 pt-4 border-t border-dashed flex items-center justify-between">
                                                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Cari Durum</span>

                                                    {/* KUSURSUZ MUHASEBE BAKİYE ROZETİ (SINGLE SOURCE OF TRUTH) */}
                                                    <div className={cn(
                                                        "px-3 py-1.5 rounded-md text-xs font-bold border",
                                                        (contact.currentBalance || 0) > 0
                                                            ? 'bg-destructive/10 text-destructive border-destructive/20'
                                                            : (contact.currentBalance || 0) < 0
                                                                ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20'
                                                                : 'bg-muted text-muted-foreground border-border'
                                                    )}>
                                                        {(contact.currentBalance || 0) > 0
                                                            ? `${Math.abs(contact.currentBalance || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL Borçlu`
                                                            : (contact.currentBalance || 0) < 0
                                                                ? `${Math.abs(contact.currentBalance || 0).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} TL Alacaklı`
                                                                : 'Bakiye Yok'}
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>

                                        {/* 🚀 KATEGORİ VE SORUMLU PANELİ (Tedarikçi Kartının Altı) */}
                                        <div className="mt-4 p-5 rounded-xl border bg-card text-card-foreground shadow-sm space-y-5 animate-in fade-in slide-in-from-top-2">

                                            <div className="space-y-2">
                                                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Fatura Kategorisi</Label>
                                                <Select value={form.watch("invoiceCategory")} onValueChange={(val) => form.setValue("invoiceCategory", val)}>
                                                    <SelectTrigger className="w-full h-9">
                                                        <SelectValue placeholder="Kategori Seçiniz">
                                                            {(() => {
                                                                const selectedId = form.watch("invoiceCategory");
                                                                if (!selectedId) return "Kategori Seçiniz";
                                                                const selectedItem = salesCategories?.find(c => c.id === selectedId);
                                                                if (!selectedItem) return "Kategori Seçiniz";

                                                                return (
                                                                    <div
                                                                        className="inline-flex items-center justify-center px-3 py-0.5 rounded-full border text-xs font-semibold"
                                                                        style={{
                                                                            borderColor: `${selectedItem.color || '#cbd5e1'}30`,
                                                                            color: selectedItem.color || '#475569',
                                                                            backgroundColor: `${selectedItem.color || '#cbd5e1'}15`
                                                                        }}
                                                                    >
                                                                        {selectedItem.name}
                                                                    </div>
                                                                );
                                                            })()}
                                                        </SelectValue>
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {salesCategories?.map((category) => (
                                                            <SelectItem key={category.id} value={category.id}>
                                                                <div className="flex items-center my-0.5">
                                                                    <div
                                                                        className="inline-flex items-center justify-center px-3 py-0.5 rounded-full border text-xs font-semibold"
                                                                        style={{
                                                                            borderColor: `${category.color || '#cbd5e1'}30`,
                                                                            color: category.color || '#475569',
                                                                            backgroundColor: `${category.color || '#cbd5e1'}15`
                                                                        }}
                                                                    >
                                                                        {category.name}
                                                                    </div>
                                                                </div>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Fatura Sorumlusu (Plasiyer)</Label>
                                                <Select value={form.watch("invoiceManager")} onValueChange={(val) => form.setValue("invoiceManager", val)}>
                                                    <SelectTrigger className="w-full h-9">
                                                        <SelectValue placeholder="Sorumlu Seçiniz">
                                                            {(() => {
                                                                const selectedId = form.watch("invoiceManager");
                                                                if (!selectedId) return "Sorumlu Seçiniz";
                                                                const selectedItem = personnelCategories?.find(c => c.id === selectedId);
                                                                if (!selectedItem) return "Sorumlu Seçiniz";

                                                                return (
                                                                    <div
                                                                        className="inline-flex items-center gap-1.5 pr-2 pl-0.5 py-0.5 rounded-full border text-xs font-semibold"
                                                                        style={{
                                                                            borderColor: `${selectedItem.color || '#cbd5e1'}30`,
                                                                            color: selectedItem.color || '#475569',
                                                                            backgroundColor: `${selectedItem.color || '#cbd5e1'}15`
                                                                        }}
                                                                    >
                                                                        <div
                                                                            className="flex items-center justify-center h-5 w-5 rounded-full text-white text-[9px] tracking-wider"
                                                                            style={{ backgroundColor: selectedItem.color || '#475569' }}
                                                                        >
                                                                            {selectedItem.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                                                                        </div>
                                                                        <span>{selectedItem.name}</span>
                                                                    </div>
                                                                );
                                                            })()}
                                                        </SelectValue>
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {personnelCategories?.map((category) => (
                                                            <SelectItem key={category.id} value={category.id}>
                                                                <div className="flex items-center my-0.5">
                                                                    <div
                                                                        className="inline-flex items-center gap-1.5 pr-2 pl-0.5 py-0.5 rounded-full border text-xs font-semibold"
                                                                        style={{
                                                                            borderColor: `${category.color || '#cbd5e1'}30`,
                                                                            color: category.color || '#475569',
                                                                            backgroundColor: `${category.color || '#cbd5e1'}15`
                                                                        }}
                                                                    >
                                                                        <div
                                                                            className="flex items-center justify-center h-5 w-5 rounded-full text-white text-[9px] tracking-wider"
                                                                            style={{ backgroundColor: category.color || '#475569' }}
                                                                        >
                                                                            {category.name.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase()}
                                                                        </div>
                                                                        <span>{category.name}</span>
                                                                    </div>
                                                                </div>
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>

                </div> {/* End of Layout Wrapper */}


                {/* --- DOCK SAFE AREA (GÖRÜNMEZ TAMPON) --- */}
                {/* Bu alan, fixed dock'un içeriği kapatmasını önler. Sabit yüksekliktedir. */}
                <div className="h-[85px] w-full" aria-hidden="true" />

            </form >

            {/* ─── Overwrite Protection Dialog ────────────────────────────────── */}
            {/* Triggered when a preset is selected but some rows already have discounts */}
            <Dialog open={overwriteDialogOpen} onOpenChange={(open) => { if (!open) { setOverwriteDialogOpen(false); setPendingPreset(null); } }}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <span className="text-amber-500">⚠</span>
                            Mevcut İskonto Tespit Edildi
                        </DialogTitle>
                        <DialogDescription className="pt-1">
                            {pendingPreset && (
                                <>
                                    <span className="font-semibold text-foreground">"{pendingPreset.name}"</span>
                                    {` (%${Number(pendingPreset.percentage).toFixed(0)}) iskontosunu nasıl uygulamak istersiniz?`}
                                </>
                            )}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex-col sm:flex-row gap-2 mt-2">
                        <Button
                            type="button"
                            variant="outline"
                            className="flex-1"
                            onClick={() => {
                                if (pendingPreset) executeApplyDiscount(pendingPreset, "empty");
                                setOverwriteDialogOpen(false);
                                setPendingPreset(null);
                                toast.success("İskonto yalnızca boş satırlara uygulandı.");
                            }}
                        >
                            Sadece Boş Satırlara
                        </Button>
                        <Button
                            type="button"
                            className="flex-1"
                            onClick={() => {
                                if (pendingPreset) executeApplyDiscount(pendingPreset, "all");
                                setOverwriteDialogOpen(false);
                                setPendingPreset(null);
                                toast.success("İskonto tüm satırlara uygulandı.");
                            }}
                        >
                            Tüm Satırları Güncelle
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

        </Form >
    );
}

