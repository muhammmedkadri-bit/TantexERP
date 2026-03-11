import { getContacts } from "@/lib/actions/contacts";
import { ContactsTable } from "@/components/contacts/contacts-table";
import { AddContactSheet } from "@/components/contacts/add-contact-sheet";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ContactType } from "@prisma/client";

export default async function ContactsPage(props: {
    searchParams: Promise<{ type?: string }>;
}) {
    const searchParams = await props.searchParams;
    const type = searchParams.type as ContactType | undefined;
    const contacts = await getContacts(type);

    // Dynamic title and description based on filter
    const getTitle = () => {
        if (type === ContactType.CUSTOMER) return "Müşteriler";
        if (type === ContactType.VENDOR) return "Tedarikçiler";
        return "Cari Hesaplar";
    };

    const getDescription = () => {
        if (type === ContactType.CUSTOMER) return "Müşterilerinizin listesini buradan yönetebilirsiniz.";
        if (type === ContactType.VENDOR) return "Tedarikçilerinizin listesini buradan yönetebilirsiniz.";
        return "Müşterilerinizin ve tedarikçilerinizin listesini buradan yönetebilirsiniz.";
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight">{getTitle()}</h2>
                    <p className="text-muted-foreground">
                        {getDescription()}
                    </p>
                </div>
                <AddContactSheet defaultType={type} />
            </div>

            <Suspense fallback={<ContactsLoading />}>
                <ContactsTable contacts={contacts} />
            </Suspense>
        </div>
    );
}

function ContactsLoading() {
    return (
        <div className="space-y-4">
            <div className="flex gap-4">
                <Skeleton className="h-10 w-full sm:max-w-xs" />
                <Skeleton className="h-10 w-full sm:w-[180px]" />
            </div>
            <div className="rounded-xl border border-border/50 h-[400px]">
                <div className="p-4 border-b border-border/50 flex gap-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <Skeleton key={i} className="h-4 flex-1" />
                    ))}
                </div>
                {[1, 2, 3, 4, 5].map((i) => (
                    <div key={i} className="p-4 flex gap-4 border-b border-border/10">
                        {[1, 2, 3, 4, 5].map((j) => (
                            <Skeleton key={j} className="h-4 flex-1" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
