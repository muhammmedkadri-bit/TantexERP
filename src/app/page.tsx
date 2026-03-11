import {
  TrendingUp,
  Users,
  ShoppingCart,
  ArrowUpRight,
  Wallet,
  Clock,
  ArrowRight,
  FileText,
  CreditCard,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getDashboardStats } from "@/lib/actions/dashboard";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";

export default async function DashboardPage() {
  const { totalRevenue, totalCash, receivables, recentActivity } = await getDashboardStats();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "TRY",
      minimumFractionDigits: 2,
    }).format(value);
  };

  const stats = [
    {
      title: "Toplam Ciro",
      value: formatCurrency(totalRevenue),
      description: "Bu ayki satışlar",
      icon: ShoppingCart,
      trend: "neutral" as const,
    },
    {
      title: "Bekleyen Tahsilat",
      value: formatCurrency(receivables),
      description: "Müşteri alacakları",
      icon: Clock,
      trend: "neutral" as const,
    },
    {
      title: "Kasa Durumu",
      value: formatCurrency(totalCash),
      description: "Tüm hesaplar",
      icon: Wallet,
      trend: "neutral" as const,
    },
    {
      title: "Net Pozisyon",
      value: formatCurrency(totalCash - receivables),
      description: "Nakit - Borçlar",
      icon: TrendingUp,
      trend: totalCash >= receivables ? ("up" as const) : ("down" as const),
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Hoş Geldiniz,</h2>
          <p className="text-muted-foreground">
            İşletmenizdeki genel durum ve bugünün özeti.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Button variant="outline" disabled>
            Rapor İndir
          </Button>
          <Link href="/invoices/new">
            <Button>Yeni Fatura</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.title} className="glass-card border-none">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground flex items-center mt-1">
                {stat.trend === "up" && (
                  <ArrowUpRight className="mr-1 h-3 w-3 text-green-500" />
                )}
                {stat.trend === "down" && (
                  <Clock className="mr-1 h-3 w-3 text-orange-500" />
                )}
                <span className={
                  stat.trend === "up" ? "text-green-500" :
                    stat.trend === "down" ? "text-orange-500" : ""
                }>
                  {stat.description}
                </span>
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4 glass-card border-none">
          <CardHeader>
            <CardTitle>Satış Analizi</CardTitle>
            <CardDescription>
              Son 12 ayın satış ve bakiye performansı.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] flex items-center justify-center border-t border-border/50">
            <div className="text-center space-y-2">
              <TrendingUp className="h-12 w-12 text-muted-foreground/20 mx-auto" />
              <p className="text-sm text-muted-foreground">Grafikler Veritabanı Bağlantısından Sonra Aktifleşecek</p>
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-3 glass-card border-none">
          <CardHeader>
            <CardTitle>Son Hareketler</CardTitle>
            <CardDescription>
              Finansal işlemler özeti.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {recentActivity.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  Henüz işlem bulunmuyor
                </div>
              ) : (
                recentActivity.map((activity) => {
                  // Determine colors and icons based on activity type
                  const isIncoming = activity.type === "payment" || activity.type === "invoice";
                  const isOutgoing = activity.type === "expense_payment" || activity.type === "purchase";

                  const bgColor =
                    activity.type === "payment" ? "bg-green-500/10" :
                      activity.type === "expense_payment" ? "bg-red-500/10" :
                        activity.type === "purchase" ? "bg-orange-500/10" :
                          "bg-blue-500/10";

                  const iconColor =
                    activity.type === "payment" ? "text-green-500" :
                      activity.type === "expense_payment" ? "text-red-500" :
                        activity.type === "purchase" ? "text-orange-500" :
                          "text-blue-500";

                  const amountColor =
                    activity.type === "payment" ? "text-green-600" :
                      activity.type === "expense_payment" ? "text-red-600" :
                        activity.type === "purchase" ? "text-orange-600" :
                          "text-blue-600";

                  const badgeText =
                    activity.type === "payment" ? "Tahsilat" :
                      activity.type === "expense_payment" ? "Ödeme" :
                        activity.type === "purchase" ? "Alış Faturası" :
                          "Fatura";

                  const signPrefix =
                    activity.type === "payment" ? "+" :
                      activity.type === "expense_payment" ? "-" :
                        "";

                  return (
                    <div key={activity.id} className="flex items-center gap-4">
                      <div className={`size-9 rounded-full flex items-center justify-center ${bgColor}`}>
                        {(activity.type === "payment" || activity.type === "expense_payment") ? (
                          <CreditCard className={`size-5 ${iconColor}`} />
                        ) : (
                          <FileText className={`size-5 ${iconColor}`} />
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium leading-none">
                            {activity.contact}
                          </p>
                          <Badge variant="outline" className="text-xs">
                            {badgeText}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {activity.description} • {formatDistanceToNow(new Date(activity.createdAt), {
                            addSuffix: true,
                            locale: tr,
                          })}
                        </p>
                      </div>
                      <div className={`text-sm font-medium ${amountColor}`}>
                        {signPrefix}{formatCurrency(activity.amount)}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            {recentActivity.length > 0 && (
              <Button variant="ghost" className="w-full mt-6 text-muted-foreground">
                <span className="flex items-center gap-2">
                  Tümünü Gör <ArrowRight className="size-4" />
                </span>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
