import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image, Font } from '@react-pdf/renderer';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

// Register a font that supports Turkish characters if possible, 
// or use standard fonts. For simplicity in this environment, we'll use standard Helvetica 
// but note that it might not support all Turkish chars perfectly without a custom font registration.
// In a real app we'd register a font like Roboto or OpenSans.
Font.register({
    family: 'Roboto',
    src: 'https://cdnjs.cloudflare.com/ajax/libs/ink/3.1.10/fonts/Roboto/roboto-light-webfont.ttf'
});

const styles = StyleSheet.create({
    page: {
        padding: 30,
        fontFamily: 'Helvetica', // Fallback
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
        backgroundColor: '#f5f5f5', // Placeholder if no logo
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
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    section: {
        marginBottom: 20,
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
    col1: { width: '40%' }, // Product
    col2: { width: '15%', textAlign: 'right' }, // Qty
    col3: { width: '15%', textAlign: 'right' }, // Price
    col4: { width: '15%', textAlign: 'right' }, // Tax
    col5: { width: '15%', textAlign: 'right' }, // Total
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
});

interface InvoicePDFProps {
    invoice: any;
    settings: any;
}

export const InvoicePDF = ({ invoice, settings }: InvoicePDFProps) => {
    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount) + ' ' + (settings?.currency || 'TRY');
    };

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        {/* If logoUrl exists, we would use Image here. For now text placeholder or conditional */}
                        {settings?.logoUrl ? (
                            <Image src={settings.logoUrl} style={styles.logo} />
                        ) : (
                            <Text>LOGO</Text>
                        )}
                    </View>
                    <View style={styles.companyInfo}>
                        <Text style={styles.companyName}>{settings?.companyName || 'Şirket Adı'}</Text>
                        <Text>{settings?.address || 'Adres Bilgisi Yok'}</Text>
                        <Text>{settings?.email} | {settings?.phone}</Text>
                        <Text>{settings?.taxOffice ? `${settings.taxOffice} V.D.` : ''} {settings?.taxId ? `- ${settings.taxId}` : ''}</Text>
                    </View>
                </View>

                {/* Title & Meta */}
                <View style={{ marginBottom: 30 }}>
                    <Text style={styles.title}>{invoice.type === 'SALE' ? 'SATIŞ FATURASI' : 'ALIŞ FATURASI'}</Text>
                    <View style={styles.row}>
                        <Text>Fatura No: {invoice.invoiceNumber}</Text>
                        <Text>Tarih: {format(new Date(invoice.date), 'dd MMMM yyyy', { locale: tr })}</Text>
                    </View>
                </View>

                {/* Info Grid */}
                <View style={styles.gridContainer}>
                    <View style={styles.col}>
                        <Text style={styles.sectionTitle}>SAYIN</Text>
                        <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>{invoice.contact?.name}</Text>
                        <Text>{invoice.contact?.address}</Text>
                        <Text>{invoice.contact?.phone}</Text>
                        <Text>{invoice.contact?.email}</Text>
                        <Text style={{ marginTop: 4 }}>{invoice.contact?.taxOffice} {invoice.contact?.taxId}</Text>
                    </View>
                    <View style={styles.col}>
                        {/* Could add shipping info or other details here */}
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
                    {invoice.items?.map((item: any, index: number) => (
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
                            <Text>{formatCurrency(Number(invoice.subTotal))}</Text>
                        </View>
                        <View style={styles.totalRow}>
                            <Text>Toplam KDV:</Text>
                            <Text>{formatCurrency(Number(invoice.taxTotal))}</Text>
                        </View>
                        <View style={[styles.totalRow, styles.grandTotal]}>
                            <Text style={styles.totalLabel}>GENEL TOPLAM:</Text>
                            <Text style={styles.totalLabel}>{formatCurrency(Number(invoice.grandTotal))}</Text>
                        </View>
                    </View>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text>{settings?.companyName} - {settings?.email} - {settings?.phone}</Text>
                    <Text>Bu belge bilgisayar ortamında oluşturulmuştur.</Text>
                </View>
            </Page>
        </Document>
    );
};
