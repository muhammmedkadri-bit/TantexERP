import { notFound } from "next/navigation";
import { getAccountById, getAccounts } from "@/lib/actions/accounts";
import { AccountDetailClient } from "@/components/finance/account-detail-client";

// Next.js 15: params is a Promise
interface PageProps {
    params: Promise<{
        id: string;
    }>;
}

export default async function AccountDetailPage({ params }: PageProps) {
    const { id } = await params;

    const [accountResult, accounts] = await Promise.all([
        getAccountById(id),
        getAccounts(),
    ]);

    if (!accountResult.success || !accountResult.data) {
        notFound();
    }

    const account = accountResult.data;

    return (
        <div className="w-full p-6">
            <AccountDetailClient
                account={account}
                accounts={accounts}
            />
        </div>
    );
}
