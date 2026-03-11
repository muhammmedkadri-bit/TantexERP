"use client";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, UserCheck, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";

export function CreateOfferDropdown() {
    const router = useRouter();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button className="gap-2">
                    Teklif Oluştur
                    <ChevronDown className="size-4" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                    onClick={() => router.push("/offers/new")}
                    className="cursor-pointer"
                >
                    <UserCheck className="size-4 mr-2" />
                    <div className="flex flex-col">
                        <span className="font-medium">Kayıtlı Müşteriye</span>
                        <span className="text-xs text-muted-foreground">Mevcut cariden seç</span>
                    </div>
                </DropdownMenuItem>
                <DropdownMenuItem
                    onClick={() => router.push("/offers/new?mode=new_customer")}
                    className="cursor-pointer"
                >
                    <UserPlus className="size-4 mr-2" />
                    <div className="flex flex-col">
                        <span className="font-medium">Yeni Müşteriye (Hızlı)</span>
                        <span className="text-xs text-muted-foreground">Cari oluştur + teklif ver</span>
                    </div>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
