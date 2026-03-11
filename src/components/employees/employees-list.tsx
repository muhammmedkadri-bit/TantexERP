"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { DynamicIcon } from "@/components/ui/dynamic-icon";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { EmployeeStatus } from "@prisma/client";
import { deleteEmployee } from "@/lib/actions/employees";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface Employee {
    id: string;
    name: string;
    position: string;
    salary: number;
    iban: string | null;
    icon?: string | null;
    startDate: Date | string;
    endDate: Date | string | null;
    status: EmployeeStatus;
    salaryPayments?: Array<{
        id: string;
        amount: number;
        period: string;
        paymentDate: Date | string;
    }>;
}

interface EmployeesListProps {
    employees: Employee[];
}

export function EmployeesList({ employees }: EmployeesListProps) {
    async function handleDelete(id: string, name: string) {
        const result = await deleteEmployee(id);

        if (result.error) {
            toast.error("Hata", {
                description: result.error,
            });
        } else {
            toast.success("Başarılı", {
                description: `${name} "İşten Çıktı" olarak işaretlendi`,
            });
        }
    }

    if (employees.length === 0) {
        return (
            <div className="rounded-xl border border-border/50 bg-white p-12 text-center">
                <p className="text-muted-foreground">Henüz personel kaydı bulunmuyor.</p>
                <p className="mt-2 text-sm text-muted-foreground">
                    Yukarıdaki butonu kullanarak yeni personel ekleyebilirsiniz.
                </p>
            </div>
        );
    }

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {employees.map((employee) => {
                const startDateObj = typeof employee.startDate === "string"
                    ? new Date(employee.startDate)
                    : employee.startDate;
                const isActive = employee.status === "ACTIVE";

                return (
                    <Card key={employee.id} className={!isActive ? "opacity-60" : ""}>
                        <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                            <div className="flex items-center gap-2">
                                <div className="flex size-10 items-center justify-center rounded-full bg-blue-100">
                                    <DynamicIcon name={employee.icon} className="size-5 text-blue-600" />
                                </div>
                                <div>
                                    <CardTitle className="text-base">{employee.name}</CardTitle>
                                    <p className="text-sm text-muted-foreground">{employee.position}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Badge variant={isActive ? "default" : "secondary"}>
                                    {isActive ? "Aktif" : "Ayrıldı"}
                                </Badge>
                                {isActive && (
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="ghost" size="icon" className="size-8">
                                                <Trash2 className="size-4 text-red-600" />
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Personeli Çıkar</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    {employee.name} adlı personeli işten çıkarmak istediğinizden emin misiniz?
                                                    Bu işlem personelin durumunu "İşten Çıktı" olarak işaretleyecek.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>İptal</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={() => handleDelete(employee.id, employee.name)}
                                                    className="bg-red-600 hover:bg-red-700"
                                                >
                                                    Çıkar
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                )}
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-2">
                                <div className="flex items-baseline justify-between">
                                    <span className="text-sm text-muted-foreground">Maaş</span>
                                    <span className="text-lg font-bold text-green-600">
                                        {new Intl.NumberFormat("tr-TR", {
                                            style: "currency",
                                            currency: "TRY",
                                        }).format(Number(employee.salary))}
                                    </span>
                                </div>
                                {employee.iban && (
                                    <div className="flex items-baseline justify-between">
                                        <span className="text-sm text-muted-foreground">IBAN</span>
                                        <span className="text-xs font-mono">
                                            {employee.iban.slice(-10)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-baseline justify-between">
                                    <span className="text-sm text-muted-foreground">Başlangıç</span>
                                    <span className="text-sm">
                                        {format(startDateObj, "dd MMM yyyy", { locale: tr })}
                                    </span>
                                </div>
                                {employee.salaryPayments && employee.salaryPayments.length > 0 && (
                                    <div className="mt-4 rounded-md bg-gray-50 p-2">
                                        <p className="text-xs text-muted-foreground">
                                            Son ödeme: {employee.salaryPayments[0].period}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}
