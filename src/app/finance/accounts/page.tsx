import { Suspense } from "react";
import { getAccounts } from "@/lib/actions/accounts";
import { AccountListClient } from "@/components/finance/account-list-client";

export default async function CashBanksPage() {
    const accounts = await getAccounts();

    return (
        <div className="w-full p-6 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Kasa ve Bankalar</h1>
                <p className="text-muted-foreground mt-2">
                    Nakit ve banka hesaplarınızın anlık durumunu takip edin.
                </p>
            </div>

            <Suspense fallback={<div className="h-64 flex items-center justify-center text-muted-foreground">Hesaplar yükleniyor...</div>}>
                <AccountListClient initialAccounts={accounts} />
            </Suspense>
        </div>
    );
}
