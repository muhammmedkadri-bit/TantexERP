"use client";

export default function HelpPage() {
    return (
        <div className="flex flex-col gap-4">
            <h1 className="text-3xl font-bold tracking-tight">Yardım Merkezi</h1>
            <div className="flex items-center justify-center h-[60vh] border-2 border-dashed rounded-xl bg-muted/30">
                <div className="text-center">
                    <h3 className="text-lg font-semibold">Yapım Aşamasında</h3>
                    <p className="text-sm text-muted-foreground">Bu modül üzerinde çalışmalarımız devam ediyor.</p>
                </div>
            </div>
        </div>
    );
}
