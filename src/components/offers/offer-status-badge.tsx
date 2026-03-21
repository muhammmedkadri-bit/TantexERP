"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { updateOfferStatus } from "@/lib/actions/offers";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

interface OfferStatusBadgeProps {
    offerId: string;
    currentStatus: string;
}

const STATUS_OPTIONS = [
    { value: "DRAFT", label: "Taslak", className: "bg-gray-100 text-gray-700 border-gray-200" },
    { value: "SENT", label: "Cevap Bekleyen", className: "bg-orange-100 text-orange-700 border-orange-200" },
    { value: "ACCEPTED", label: "Onaylanan", className: "bg-blue-100 text-blue-700 border-blue-200" },
    { value: "REJECTED", label: "Reddedilen", className: "bg-red-100 text-red-700 border-red-200" },
    { value: "CANCELLED", label: "İptal Edilen", className: "bg-red-100 text-red-700 border-red-200" },
    { value: "CONVERTED", label: "Faturalanan", className: "bg-green-100 text-green-700 border-green-200" },
    { value: "EXPIRED", label: "Süresi Geçmiş", className: "bg-red-100 text-red-700 border-red-200" },
];

export function OfferStatusBadge({ offerId, currentStatus }: OfferStatusBadgeProps) {
    const router = useRouter();
    const [isUpdating, setIsUpdating] = useState(false);

    const getCurrentStatusConfig = () => {
        return STATUS_OPTIONS.find(s => s.value === currentStatus) || STATUS_OPTIONS[0];
    };

    const handleStatusChange = async (newStatus: string) => {
        if (newStatus === currentStatus) return;

        setIsUpdating(true);
        const result = await updateOfferStatus(offerId, newStatus);
        setIsUpdating(false);

        if (result.error) {
            toast.error(result.error);
        } else {
            toast.success("Teklif durumu güncellendi");
            router.refresh();
        }
    };

    const currentConfig = getCurrentStatusConfig();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 px-2 h-auto hover:bg-transparent"
                    disabled={isUpdating}
                >
                    <Badge className={`${currentConfig.className} hover:${currentConfig.className}`}>
                        {currentConfig.label}
                    </Badge>
                    <ChevronDown className="size-3 text-muted-foreground" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
                {STATUS_OPTIONS.filter(s => s.value !== "EXPIRED").map((status) => (
                    <DropdownMenuItem
                        key={status.value}
                        onClick={() => handleStatusChange(status.value)}
                        disabled={status.value === currentStatus}
                        className={status.value === currentStatus ? "opacity-50" : "cursor-pointer"}
                    >
                        <Badge className={`${status.className} hover:${status.className} mr-2`}>
                            {status.label}
                        </Badge>
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
