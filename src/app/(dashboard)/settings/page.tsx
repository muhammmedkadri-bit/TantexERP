import { Suspense } from "react";
import { Settings as SettingsIcon } from "lucide-react";
import { getSettings } from "@/lib/actions/settings";
import { SettingsForm } from "@/components/settings/settings-form";
import { Skeleton } from "@/components/ui/skeleton";

export default async function SettingsPage() {
    const settings = await getSettings();

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-xl">
                    <SettingsIcon className="h-8 w-8 text-primary" />
                </div>
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Şirket Bilgileri</h1>
                    <p className="text-muted-foreground">
                        Şirketinizin temel bilgilerini buradan yönetebilirsiniz.
                    </p>
                </div>
            </div>

            <Suspense fallback={<SettingsLoading />}>
                <SettingsForm initialSettings={settings} />
            </Suspense>
        </div>
    );
}

function SettingsLoading() {
    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="h-[400px] col-span-2 rounded-xl" />
                <Skeleton className="h-[400px] rounded-xl" />
            </div>
        </div>
    );
}
