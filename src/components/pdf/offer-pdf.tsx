import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image, Font } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

// Font registration (same as invoice)
Font.register({
    family: 'Roboto',
    src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-light-webfont.ttf'
});

const styles = StyleSheet.create({
    page: {
        padding: 30,
        fontFamily: 'Helvetica',
        fontSize: 10,
        color: '#333',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 20,
    },
    logoContainer: {
        width: 60,
        height: 60,
        backgroundColor: '#f5f5f5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    logo: {
        width: '100%',
        height: '100%',
        objectFit: 'contain',
    },
    companyInfo: {
        textAlign: 'right',
    },
    companyName: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 12,
        color: '#666',
        marginBottom: 20,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    sectionTitle: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 4,
    },
    gridContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 30,
    },
    col: {
        width: '48%',
    },
    table: {
        width: '100%',
        marginBottom: 20,
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#f9fafb',
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
        padding: 8,
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#f3f4f6',
        padding: 8,
    },
    th: {
        fontWeight: 'bold',
        fontSize: 9,
        color: '#6b7280',
    },
    td: {
        fontSize: 9,
    },
    col1: { width: '40%' },
    col2: { width: '15%', textAlign: 'right' },
    col3: { width: '15%', textAlign: 'right' },
    col4: { width: '15%', textAlign: 'right' },
    col5: { width: '15%', textAlign: 'right' },
    totalsContainer: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    totalsTable: {
        width: '40%',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
        paddingVertical: 4,
    },
    totalLabel: {
        fontWeight: 'bold',
    },
    grandTotal: {
        borderTopWidth: 1,
        borderTopColor: '#333',
        paddingTop: 8,
        marginTop: 4,
        fontSize: 12,
        fontWeight: 'bold',
    },
    footer: {
        position: 'absolute',
        bottom: 30,
        left: 30,
        right: 30,
        textAlign: 'center',
        fontSize: 8,
        color: '#9ca3af',
        borderTopWidth: 1,
        borderTopColor: '#eee',
        paddingTop: 10,
    },
    notes: {
        marginTop: 20,
        padding: 10,
        backgroundColor: '#f9fafb',
        borderRadius: 4,
    }
});

interface OfferPDFProps {
    offer: any;
    settings: any;
}

export const OfferPDF = ({ offer, settings }: OfferPDFProps) => {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount) + ' ' + (settings?.currency || 'TRY');
    };

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        {settings?.logoUrl ? (
                            <Image src={settings.logoUrl} style={styles.logo} />
                        ) : (
                            <Text>LOGO</Text>
                        )}
                    </View>
                    <View style={styles.companyInfo}>
                        <Text style={styles.companyName}>{settings?.companyName || 'Şirket Adı'}</Text>
                        <Text>{settings?.address}</Text>
                        <Text>{settings?.email} | {settings?.phone}</Text>
                    </View>
                </View>

                {/* Title */}
                <View style={{ marginBottom: 30 }}>
                    <Text style={styles.title}>TEKLİF FORMU</Text>
                    <View style={styles.row}>
                        <Text>Teklif No: {offer.offerNumber}</Text>
                        <Text>Tarih: {format(new Date(offer.date), 'dd MMMM yyyy', { locale: tr })}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text>Durum: {offer.status}</Text>
                        <Text>Geçerlilik: {format(new Date(offer.validUntil), 'dd MMMM yyyy', { locale: tr })}</Text>
                    </View>
                </View>

                {/* Info Grid */}
                <View style={styles.gridContainer}>
                    <View style={styles.col}>
                        <Text style={styles.sectionTitle}>SAYIN</Text>
                        <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>{offer.contact?.name}</Text>
                        <Text>{offer.contact?.address}</Text>
                        <Text>{offer.contact?.phone}</Text>
                        <Text>{offer.contact?.email}</Text>
                    </View>
                </View>

                {/* Items Table */}
                <View style={styles.table}>
                    <View style={styles.tableHeader}>
                        <Text style={[styles.th, styles.col1]}>Ürün / Hizmet</Text>
                        <Text style={[styles.th, styles.col2]}>Miktar</Text>
                        <Text style={[styles.th, styles.col3]}>Birim Fiyat</Text>
                        <Text style={[styles.th, styles.col4]}>KDV</Text>
                        <Text style={[styles.th, styles.col5]}>Tutar</Text>
                    </View>
                    {offer.items?.map((item: any, index: number) => (
                        <View key={index} style={styles.tableRow}>
                            <Text style={[styles.td, styles.col1]}>{item.product?.name}</Text>
                            <Text style={[styles.td, styles.col2]}>{item.quantity}</Text>
                            <Text style={[styles.td, styles.col3]}>{formatCurrency(Number(item.unitPrice))}</Text>
                            <Text style={[styles.td, styles.col4]}>%{Number(item.taxRate)}</Text>
                            <Text style={[styles.td, styles.col5]}>{formatCurrency(Number(item.totalAmount))}</Text>
                        </View>
                    ))}
                </View>

                {/* Totals */}
                <View style={styles.totalsContainer}>
                    <View style={styles.totalsTable}>
                        <View style={styles.totalRow}>
                            <Text>Ara Toplam:</Text>
                            <Text>{formatCurrency(Number(offer.subTotal))}</Text>
                        </View>
                        <View style={styles.totalRow}>
                            <Text>Toplam KDV:</Text>
                            <Text>{formatCurrency(Number(offer.taxTotal))}</Text>
                        </View>
                        <View style={[styles.totalRow, styles.grandTotal]}>
                            <Text style={styles.totalLabel}>TEKLİF TOPLAMI:</Text>
                            <Text style={styles.totalLabel}>{formatCurrency(Number(offer.grandTotal))}</Text>
                        </View>
                    </View>
                </View>

                {/* Notes */}
                {offer.notes && (
                    <View style={styles.notes}>
                        <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>Notlar:</Text>
                        <Text>{offer.notes}</Text>
                    </View>
                )}

                {/* Footer */}
                <View style={styles.footer}>
                    <Text>{settings?.companyName} - {settings?.email} - {settings?.phone}</Text>
                    <Text>Bu bir tekliftir. Onaylanması durumunda fatura düzenlenecektir.</Text>
                </View>
            </Page>
        </Document>
    );
};
