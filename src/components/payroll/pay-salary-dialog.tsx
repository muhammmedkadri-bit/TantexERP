"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { DatePickerWheel } from "@/components/ui/date-picker-wheel";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { paySalary } from "@/lib/actions/payroll";
import { toast } from "sonner";

interface PaySalaryDialogProps {
    employee: {
        id: string;
        name: string;
        position: string;
        salary: number;
    };
    accounts: Array<{ id: string; name: string; type: string }>;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function PaySalaryDialog({ employee, accounts, open, onOpenChange }: PaySalaryDialogProps) {
    const [loading, setLoading] = useState(false);
    const [paymentDate, setPaymentDate] = useState<Date>(new Date());
    const [amount, setAmount] = useState(employee.salary.toString());

    // Generate period (e.g., "Ocak 2024")
    const currentPeriod = format(new Date(), "MMMM yyyy", { locale: tr });

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setLoading(true);

        const formData = new FormData(e.currentTarget);
        const period = formData.get("period") as string;
        const accountId = formData.get("accountId") as string;

        const result = await paySalary({
            employeeId: employee.id,
            amount: parseFloat(amount),
            period,
            accountId,
            paymentDate,
        });

        setLoading(false);

        if (result.error) {
            if (result.duplicate) {
                toast.warning("Uyarı", {
                    description: typeof result.error === "string" ? result.error : "Bir hata oluştu",
                });
            } else {
                toast.error("Hata", {
                    description: typeof result.error === "string" ? result.error : "Bir hata oluştu",
                });
            }
        } else {
            toast.success("Başarılı", {
                description: `${employee.name} için maaş ödemesi yapıldı`,
            });
            onOpenChange(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Maaş Öde</DialogTitle>
                    <DialogDescription>
                        {employee.name} için maaş ödemesi yapın. Hesap bakiyeniz otomatik güncellenecek.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit}>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label>Personel</Label>
                            <div className="rounded-md border bg-gray-50 p-3">
                                <p className="font-medium">{employee.name}</p>
                                <p className="text-sm text-muted-foreground">{employee.position}</p>
                            </div>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="amount">Ödenecek Tutar (₺)</Label>
                            <Input
                                id="amount"
                                type="number"
                                step="0.01"
                                min="0"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                required
                            />
                            <p className="text-xs text-muted-foreground">
                                Kayıtlı maaş: {new Intl.NumberFormat("tr-TR", {
                                    style: "currency",
                                    currency: "TRY",
                                }).format(Number(employee.salary))}
                            </p>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="period">Dönem</Label>
                            <Input
                                id="period"
                                name="period"
                                placeholder="Örn: Ocak 2024"
                                defaultValue={currentPeriod}
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="paymentDate">Ödeme Tarihi</Label>
                            <DatePickerWheel
                                value={paymentDate}
                                onChange={(d) => d && setPaymentDate(d)}
                                placeholder="Tarih seçin"
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="accountId">Ödeme Hesabı</Label>
                            <Select name="accountId" required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Hesap seçin" />
                                </SelectTrigger>
                                <SelectContent>
                                    {accounts.map((account) => (
                                        <SelectItem key={account.id} value={account.id}>
                                            {account.name} ({account.type === "CASH" ? "Kasa" : "Banka"})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            İptal
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? "Ödeniyor..." : "Maaş Öde"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
