import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getExpenses } from "@/lib/actions/expenses";
import { getEmployees } from "@/lib/actions/employees";
import { getAccounts } from "@/lib/actions/accounts";
import { ExpenseDialog } from "@/components/expenses/expense-dialog";
import { ExpensesTable } from "@/components/expenses/expenses-table";
import { EmployeeDialog } from "@/components/employees/employee-dialog";
import { EmployeesList } from "@/components/employees/employees-list";
import { PayrollTable } from "@/components/payroll/payroll-table";
import { EmployeeStatus } from "@prisma/client";

export default async function GeneralExpensesPage() {
    // Fetch all data in parallel
    const [expenses, employees, accounts] = await Promise.all([
        getExpenses(),
        getEmployees(),
        getAccounts(),
    ]);

    interface SalaryPaymentData {
        id: string;
        amount: number;
        period: string;
        paymentDate: Date | string;
    }

    interface EmployeeData {
        id: string;
        name: string;
        status: EmployeeStatus;
        salary: number;
        position: string;
        iban: string | null;
        startDate: Date | string;
        endDate: Date | string | null;
        icon?: string | null;
        salaryPayments?: SalaryPaymentData[];
    }

    // Parse data
    const expensesData = typeof expenses === "string" ? JSON.parse(expenses) : expenses;
    const employeesData: EmployeeData[] = typeof employees === "string" ? JSON.parse(employees) : employees;
    const accountsData = typeof accounts === "string" ? JSON.parse(accounts) : accounts;

    // Calculate payroll summary
    const activeEmployees = employeesData.filter((e) => e.status === "ACTIVE");
    const totalMonthlySalary = activeEmployees.reduce(
        (sum: number, e) => sum + Number(e.salary),
        0
    );

    // This month's payments (simple calculation, can be improved)
    const currentMonth = new Date().toLocaleString("tr-TR", { month: "long", year: "numeric" });
    const paidThisMonth = activeEmployees.reduce((sum: number, e) => {
        const payment = e.salaryPayments?.find((p) => p.period === currentMonth);
        return sum + (payment ? Number(payment.amount) : 0);
    }, 0);
    const pendingSalary = totalMonthlySalary - paidThisMonth;

    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-zinc-900">Maaş ve Giderler Yönetimi</h1>
                <p className="text-muted-foreground">
                    Personel maaşları, kira ve faturalar gibi giderleri takip edin
                </p>
            </div>

            <Tabs defaultValue="expenses" className="w-full">
                <TabsList className="grid w-full max-w-md grid-cols-3">
                    <TabsTrigger value="expenses">Giderler</TabsTrigger>
                    <TabsTrigger value="employees">Personel</TabsTrigger>
                    <TabsTrigger value="payroll">Maaşlar</TabsTrigger>
                </TabsList>

                {/* TAB 1: EXPENSES */}
                <TabsContent value="expenses" className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">Genel Giderler</h2>
                            <p className="text-sm text-muted-foreground">
                                Kira, fatura, ulaşım gibi tüm giderlerinizi kaydedin
                            </p>
                        </div>
                        <ExpenseDialog accounts={accountsData} />
                    </div>

                    <ExpensesTable expenses={expensesData} />
                </TabsContent>

                {/* TAB 2: EMPLOYEES */}
                <TabsContent value="employees" className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-semibold">Personel Listesi</h2>
                            <p className="text-sm text-muted-foreground">
                                Çalışanların bilgileri ve maaş detayları
                            </p>
                        </div>
                        <EmployeeDialog />
                    </div>

                    <EmployeesList employees={employeesData} />
                </TabsContent>

                {/* TAB 3: PAYROLL */}
                <TabsContent value="payroll" className="space-y-4">
                    <div>
                        <h2 className="text-lg font-semibold mb-4">Maaş Ödemeleri</h2>

                        {/* Summary Cards */}
                        <div className="grid gap-4 md:grid-cols-3 mb-6">
                            <div className="rounded-xl border border-border/50 bg-white p-6 shadow-sm">
                                <div className="text-sm font-medium text-muted-foreground">
                                    Bu Ay Toplam Maaş
                                </div>
                                <div className="mt-2 text-2xl font-bold text-zinc-900">
                                    {new Intl.NumberFormat("tr-TR", {
                                        style: "currency",
                                        currency: "TRY",
                                    }).format(totalMonthlySalary)}
                                </div>
                            </div>
                            <div className="rounded-xl border border-border/50 bg-white p-6 shadow-sm">
                                <div className="text-sm font-medium text-muted-foreground">
                                    Ödenen Maaş
                                </div>
                                <div className="mt-2 text-2xl font-bold text-green-600">
                                    {new Intl.NumberFormat("tr-TR", {
                                        style: "currency",
                                        currency: "TRY",
                                    }).format(paidThisMonth)}
                                </div>
                            </div>
                            <div className="rounded-xl border border-border/50 bg-white p-6 shadow-sm">
                                <div className="text-sm font-medium text-muted-foreground">
                                    Bekleyen Maaş
                                </div>
                                <div className="mt-2 text-2xl font-bold text-orange-600">
                                    {new Intl.NumberFormat("tr-TR", {
                                        style: "currency",
                                        currency: "TRY",
                                    }).format(pendingSalary)}
                                </div>
                            </div>
                        </div>

                        {/* Payroll Table */}
                        <div>
                            <h3 className="text-sm font-medium text-muted-foreground mb-3">
                                Bu ayın maaş ödemelerini detaylarıyla görün
                            </h3>
                            <PayrollTable employees={employeesData} accounts={accountsData} />
                        </div>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
