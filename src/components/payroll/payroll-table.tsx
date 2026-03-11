"use client";

import { useState } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { CheckCircle2, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { PaySalaryDialog } from "./pay-salary-dialog";

interface Employee {
    id: string;
    name: string;
    position: string;
    salary: number;
    salaryPayments?: Array<{
        id: string;
        amount: number;
        period: string;
        paymentDate: Date | string;
    }>;
}

interface PayrollTableProps {
    employees: Employee[];
    accounts: Array<{ id: string; name: string; type: string }>;
}

export function PayrollTable({ employees, accounts }: PayrollTableProps) {
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);

    // Get current period
    const currentPeriod = format(new Date(), "MMMM yyyy", { locale: tr });

    function handlePaySalary(employee: Employee) {
        setSelectedEmployee(employee);
        setDialogOpen(true);
    }

    // Check if employee has been paid for current period
    function isPaidThisMonth(employee: Employee): boolean {
        if (!employee.salaryPayments || employee.salaryPayments.length === 0) {
            return false;
        }
        return employee.salaryPayments.some(payment => payment.period === currentPeriod);
    }

    const activeEmployees = employees.filter(e => e);

    if (activeEmployees.length === 0) {
        return (
            <div className="rounded-xl border border-border/50 bg-white p-12 text-center">
                <p className="text-muted-foreground">Henüz personel kaydı bulunmuyor.</p>
                <p className="mt-2 text-sm text-muted-foreground">
                    Önce "Personel" sekmesinden çalışan ekleyin.
                </p>
            </div>
        );
    }

    return (
        <>
            <div className="rounded-xl border border-border/50 bg-white shadow-sm overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Personel</TableHead>
                            <TableHead>Pozisyon</TableHead>
                            <TableHead className="text-right">Maaş</TableHead>
                            <TableHead>Son Ödeme</TableHead>
                            <TableHead>Durum</TableHead>
                            <TableHead className="text-right">İşlem</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {activeEmployees.map((employee) => {
                            const isPaid = isPaidThisMonth(employee);
                            const lastPayment = employee.salaryPayments?.[0];

                            return (
                                <TableRow key={employee.id}>
                                    <TableCell className="font-medium">{employee.name}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {employee.position}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">
                                        {new Intl.NumberFormat("tr-TR", {
                                            style: "currency",
                                            currency: "TRY",
                                        }).format(Number(employee.salary))}
                                    </TableCell>
                                    <TableCell>
                                        {lastPayment ? (
                                            <div className="text-sm">
                                                <p className="font-medium">{lastPayment.period}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {format(
                                                        typeof lastPayment.paymentDate === "string"
                                                            ? new Date(lastPayment.paymentDate)
                                                            : lastPayment.paymentDate,
                                                        "dd MMM yyyy",
                                                        { locale: tr }
                                                    )}
                                                </p>
                                            </div>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">-</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {isPaid ? (
                                            <div className="flex items-center gap-2 text-green-600">
                                                <CheckCircle2 className="size-4" />
                                                <span className="text-sm font-medium">Ödendi</span>
                                            </div>
                                        ) : (
                                            <span className="text-sm text-orange-600">Bekliyor</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            size="sm"
                                            className="gap-2"
                                            onClick={() => handlePaySalary(employee)}
                                            variant={isPaid ? "outline" : "default"}
                                        >
                                            <DollarSign className="size-4" />
                                            {isPaid ? "Yeniden Öde" : "Maaş Öde"}
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>

            {selectedEmployee && (
                <PaySalaryDialog
                    employee={selectedEmployee}
                    accounts={accounts}
                    open={dialogOpen}
                    onOpenChange={setDialogOpen}
                />
            )}
        </>
    );
}
