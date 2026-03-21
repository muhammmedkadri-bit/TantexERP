import { getContacts } from "@/lib/actions/contacts";
import { ContactsTable } from "@/components/contacts/contacts-table";
import { AddContactSheet } from "@/components/contacts/add-contact-sheet";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ContactType } from "@prisma/client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata = {
    title: "Tedarikçiler | Tantex ERP",
    description: "Tedarikçi listesini yönetin",
};

export default async function VendorsPage() {
    const contacts = await getContacts(ContactType.VENDOR);

    return (
        <div className="space-y-4">
            {/* ─── Page Header — identical to contacts/page.tsx ─────────── */}
            <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight text-zinc-900">
                        Tedarikçiler
                    </h1>
                    <p className="text-muted-foreground">
                        Tüm tedarikçilerinizi buradan yönetebilirsiniz.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <AddContactSheet defaultType={ContactType.VENDOR} label="Yeni Tedarikçi Oluştur" buttonVariant="red-glass" />
                </div>
            </div>

            {/* ─── Table ────────────────────────────────────────────────── */}
            <Suspense fallback={<VendorsLoading />}>
                <ContactsTable contacts={contacts} />
            </Suspense>
        </div>
    );
}

function VendorsLoading() {
    return (
        <div className="space-y-4">
            {/* Toolbar skeleton */}
            <div className="flex justify-between gap-4">
                <Skeleton className="h-10 w-36" />
                <Skeleton className="h-10 w-96" />
            </div>
            {/* Table skeleton */}
            <div className="rounded-xl border border-border/50 h-[400px] overflow-hidden">
                <div className="p-4 border-b border-border/50 flex gap-4 bg-muted/40">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <Skeleton key={i} className="h-4 flex-1" />
                    ))}
                </div>
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <div
                        key={i}
                        className="p-4 flex gap-4 border-b border-border/10"
                    >
                        <Skeleton className="h-4 w-5 shrink-0" />
                        {[1, 2, 3, 4, 5].map((j) => (
                            <Skeleton key={j} className="h-4 flex-1" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
