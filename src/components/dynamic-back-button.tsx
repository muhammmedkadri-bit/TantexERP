"use client";

import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function DynamicBackButton() {
    const router = useRouter();
    const [backText, setBackText] = useState("Geri Dön");

    useEffect(() => {
        // Run only on client side
        if (typeof document !== "undefined") {
            const referrer = document.referrer;
            if (referrer.includes("/invoices")) {
                setBackText("Satış Faturalarına Dön");
            } else if (referrer.includes("/offers")) {
                setBackText("Satış Tekliflerine Dön");
            }
        }
    }, []);

    return (
        <Button
            variant="ghost"
            className="text-muted-foreground hover:text-foreground hover:bg-zinc-100 pl-0 mt-2 mb-4 h-8"
            onClick={() => router.back()}
        >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {backText}
        </Button>
    );
}
