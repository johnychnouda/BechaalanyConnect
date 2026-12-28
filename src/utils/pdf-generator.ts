import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { ProcessedOrder } from '@/components/dashboard/orderRow';
import { formatAmount } from '@/utils/money';
import { orderStatusLabel } from '@/utils/order-status';

type JsPdfExtras = {
    addFileToVFS: (filename: string, data: string) => void;
    addFont: (postScriptName: string, id: string, fontStyle: string) => void;
    internal: { pageSize: { getWidth: () => number } };
    lastAutoTable: { finalY: number };
};

type ReceiptOrder = ProcessedOrder & { users_id?: number; locale?: string };

// Fetched once per visit. It is registered on every document: jsPDF keeps fonts per
// document, so a second receipt used to come out in the default font, without Arabic.
let amiriFont: Promise<{ regular: string; bold: string }> | null = null;

const AMIRI_FONT_FAMILY = 'Amiri';
const AMIRI_FONT_REGULAR_FILE = 'Amiri-Regular.ttf';
const AMIRI_FONT_BOLD_FILE = 'Amiri-Bold.ttf';
const AMIRI_FONT_REGULAR_PUBLIC_PATH = '/fonts/Amiri-Regular.ttf';
const AMIRI_FONT_BOLD_PUBLIC_PATH = '/fonts/Amiri-Bold.ttf';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000; // process in chunks to avoid call stack limits
    for (let i = 0; i < bytes.length; i += chunkSize) {
        const chunk = bytes.subarray(i, i + chunkSize);
        binary += String.fromCharCode.apply(null, Array.from(chunk));
    }
    return btoa(binary);
}

async function loadFont(path: string): Promise<string> {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`Failed to load ${path}`);
    return arrayBufferToBase64(await response.arrayBuffer());
}

async function registerAmiriFont(doc: jsPDF): Promise<void> {
    amiriFont ??= Promise.all([loadFont(AMIRI_FONT_REGULAR_PUBLIC_PATH), loadFont(AMIRI_FONT_BOLD_PUBLIC_PATH)])
        .then(([regular, bold]) => ({ regular, bold }))
        .catch((error) => {
            amiriFont = null; // let the next download try again
            throw error;
        });
    const { regular, bold } = await amiriFont;
    const extras = doc as unknown as JsPdfExtras;
    extras.addFileToVFS(AMIRI_FONT_REGULAR_FILE, regular);
    extras.addFileToVFS(AMIRI_FONT_BOLD_FILE, bold);
    extras.addFont(AMIRI_FONT_REGULAR_FILE, AMIRI_FONT_FAMILY, 'normal');
    extras.addFont(AMIRI_FONT_BOLD_FILE, AMIRI_FONT_FAMILY, 'bold');
}

// An Arabic phrase, a Latin/number phrase, the spaces between them, or punctuation.
const RTL_LINE_PARTS =
    /[\u0600-\u06FF](?:[\u0600-\u06FF\s]*[\u0600-\u06FF])?|[^\s:·\u0600-\u06FF](?:[^·\u0600-\u06FF]*[^\s:·\u0600-\u06FF])?|\s+|[:·]/g;

// A bracket around Arabic words is drawn on its own, and mirrored as on any Arabic page.
const MIRRORED: Record<string, string> = { '(': ')', ')': '(', '[': ']', ']': '[' };

/** "Netflix (" is "Netflix" and a bracket that belongs to the Arabic word after it. */
function detachBrackets(part: string): string[] {
    const count = (brackets: RegExp) => part.match(brackets)?.length ?? 0;
    const extra = count(/[([]/g) - count(/[)\]]/g);
    const pieces = extra > 0 ? part.match(/^(.*?)(\s*)([([])$/) : extra < 0 ? part.match(/^([)\]])(\s*)(.*)$/) : null;
    return pieces ? pieces.slice(1).filter(Boolean) : [part];
}

/**
 * Draws one right-to-left line ending at `right`. jsPDF orders mixed text wrongly ("11 GB"
 * after an Arabic word comes out scrambled, dates reversed), so each phrase is drawn on its
 * own, from right to left.
 */
function drawRtlLine(doc: jsPDF, line: string, right: number, y: number): void {
    let x = right;
    for (const part of (line.match(RTL_LINE_PARTS) ?? []).flatMap(detachBrackets)) {
        if (part.trim()) doc.text(MIRRORED[part] ?? part, x, y, { align: 'right' });
        x -= doc.getTextWidth(part);
    }
}

export interface OrderReceiptData {
    orderId: number;
    orderDate: string;
    status: string;
    productName: string;
    productVariation: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
    recipientInfo: string;
    Customer?: {
        username: string;
        email: string;
        phone_number: string;
        country?: string;
        business_location?: string;
        business_name?: string;
    }
}

export const generateOrderReceipt = async (orderData: OrderReceiptData, locale?: string): Promise<void> => {
    try {
        const doc = new jsPDF();

        // Register and use Amiri font for Arabic support
        await registerAmiriFont(doc);
        doc.setFont(AMIRI_FONT_FAMILY, 'normal');
        const isArabic = locale === 'ar';

        // Set document properties
        doc.setProperties({
            title: `${locale === 'ar' ? 'إيصال الطلب' : 'Order Receipt'} #${orderData.orderId}`,
            subject: `${locale === 'ar' ? 'إيصال الطلب' : 'Order Receipt'}`,
            author: 'Bechaalany Connect',
            creator: 'Bechaalany Connect'
        });

        // Add company logo/header
        doc.setFontSize(24);
        doc.setTextColor(191, 40, 27); // #bf281b
        doc.text('Bechaalany Connect', 105, 20, { align: 'center' });

        doc.setFontSize(12);
        doc.setTextColor(100, 100, 100);
        doc.text(`${locale === 'ar' ? 'إيصال الطلب' : 'Order Receipt'}`, 105, 30, { align: 'center' });

        // Add receipt details
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);

        // Compute mirrored X positions for RTL
        const pageWidth = (doc as unknown as JsPdfExtras).internal.pageSize.getWidth();
        const leftColX = 20;
        const rightColX = 120;
        const leftColX_AR = pageWidth - rightColX; // mirror of 120 from right
        const rightColX_AR = pageWidth - leftColX; // mirror of 20 from right

        // Left column (LTR) / Right column (RTL)
        if (!isArabic) {
            doc.text(`${locale === 'ar' ? 'تفاصيل الإيصال' : 'Receipt Details'}:`, leftColX, 50);
            doc.text(`${locale === 'ar' ? 'رقم الطلب' : 'Order ID'}: #${orderData.orderId}`, leftColX, 60);
            doc.text(`${locale === 'ar' ? 'التاريخ' : 'Date'}: ${orderData.orderDate}`, leftColX, 70);
            doc.text(`${locale === 'ar' ? 'الحالة' : 'Status'}: ${orderData.status}`, leftColX, 80);
        } else {
            drawRtlLine(doc, 'تفاصيل الإيصال:', rightColX_AR, 50);
            drawRtlLine(doc, `رقم الطلب: #${orderData.orderId}`, rightColX_AR, 60);
            drawRtlLine(doc, `التاريخ: ${orderData.orderDate}`, rightColX_AR, 70);
            drawRtlLine(doc, `الحالة: ${orderData.status}`, rightColX_AR, 80);
        }

        // Right column (LTR) / Left column (RTL) - Customer Information
        if (!isArabic) {
            doc.text(`${locale === 'ar' ? 'معلومات العميل' : 'Customer Information'}:`, rightColX, 50);
            if (orderData.Customer?.username) {
                doc.text(`${locale === 'ar' ? 'الاسم' : 'Name'}: ${orderData.Customer.username}`, rightColX, 60);
            }
            if (orderData.Customer?.email) {
                doc.text(`${locale === 'ar' ? 'البريد الإلكتروني' : 'Email'}: ${orderData.Customer.email}`, rightColX, 70);
            }
            if (orderData.Customer?.phone_number) {
                doc.text(`${locale === 'ar' ? 'الهاتف' : 'Phone'}: ${orderData.Customer.phone_number}`, rightColX, 80);
            }
        } else {
            drawRtlLine(doc, 'معلومات العميل:', leftColX_AR, 50);
            if (orderData.Customer?.username) {
                drawRtlLine(doc, `الاسم: ${orderData.Customer.username}`, leftColX_AR, 60);
            }
            if (orderData.Customer?.email) {
                drawRtlLine(doc, `البريد الإلكتروني: ${orderData.Customer.email}`, leftColX_AR, 70);
            }
            if (orderData.Customer?.phone_number) {
                drawRtlLine(doc, `الهاتف: ${orderData.Customer.phone_number}`, leftColX_AR, 80);
            }
        }
            
        // Product details table - positioned below customer info
        const rawRows: [string, string][] = [
            [`${isArabic ? 'المنتج' : 'Product'}`, orderData.productName],
            [`${isArabic ? 'النوع' : 'Variation'}`, orderData.productVariation],
            [`${isArabic ? 'الكمية' : 'Quantity'}`, orderData.quantity.toString()],
            [`${isArabic ? 'معلومات المستلم' : 'Recipient Information'}`, orderData.recipientInfo],
            [`${isArabic ? 'سعر الوحدة' : 'Unit Price'}`, `$${formatAmount(orderData.unitPrice)}`],
            [`${isArabic ? 'السعر الإجمالي' : 'Total Price'}`, `$${formatAmount(orderData.totalPrice)}`]
        ];
        const tableData = isArabic
            ? rawRows.map(([label, value]) => [value, label]) // reverse columns for RTL: Details | Item
            : rawRows; // Item | Details

        const pageWidthTable = (doc as unknown as JsPdfExtras).internal.pageSize.getWidth();
        const rightMargin = 20;
        const labelColWidth = 40;
        const valueColWidth = 80;
        const totalTableWidth = labelColWidth + valueColWidth;

        let rtlCellText: string[] = [];
        autoTable(doc, {
            startY: 100 , // Position table below customer info
            head: [
                isArabic
                    ? [`${'التفاصيل'}`, `${'العنصر'}`] // reverse order for RTL
                    : [`${'Item'}`, `${'Details'}`]
            ],
            body: tableData,
            theme: 'grid',
            headStyles: {
                fillColor: [214, 50, 36], // #d63224
                textColor: 255,
                fontStyle: 'bold',
                font: AMIRI_FONT_FAMILY,
                halign: (isArabic ? 'right' : 'left') as 'right' | 'left',
            },
            styles: {
                fontSize: 10,
                cellPadding: 5,
                font: AMIRI_FONT_FAMILY,
                halign: (isArabic ? 'right' : 'left') as 'right' | 'left',
            },
            didParseCell: (data: { cell: { styles: { font: string; halign: string } } }) => {
                if (isArabic) {
                    data.cell.styles.font = AMIRI_FONT_FAMILY;
                    data.cell.styles.halign = 'right';
                }
            },
            // The table lays the cells out from their text; the text itself is then drawn by
            // drawRtlLine, for the same reason as the lines above.
            willDrawCell: (data) => {
                if (!isArabic) return;
                rtlCellText = data.cell.text;
                data.cell.text = [];
            },
            didDrawCell: (data) => {
                if (!isArabic) return;
                const size = doc.getFontSize() / doc.internal.scaleFactor;
                rtlCellText.forEach((line, i) => {
                    drawRtlLine(doc, line, data.cell.x + data.cell.width - data.cell.padding('right'), data.cell.y + data.cell.padding('top') + size * (0.85 + i * 1.15));
                });
            },
            columnStyles: {
                // For RTL, first column is Details (wider), second is Item (narrow)
                0: { fontStyle: isArabic ? 'normal' : 'bold', cellWidth: isArabic ? valueColWidth : labelColWidth },
                1: { cellWidth: isArabic ? labelColWidth : valueColWidth }
            },
            tableWidth: totalTableWidth,
            margin: isArabic
                ? { left: pageWidthTable - rightMargin - totalTableWidth, right: rightMargin }
                : { left: 20, right: 20 }
        });

        // Get the table's end position to avoid overlap
        const tableEndY = (doc as unknown as JsPdfExtras).lastAutoTable.finalY || (140);

        // Footer - positioned below the table with proper spacing
        const footerY = tableEndY + 20; // Add 20px spacing after table

        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        const footer = locale === 'ar'
            ? ['شكراً لشرائكم!', 'للدعم، تواصل مع فريق خدمة العملاء.']
            : ['Thank you for your purchase!', 'For support, contact our customer service team.'];
        footer.forEach((line, i) => {
            const y = footerY + i * 5;
            if (locale === 'ar') drawRtlLine(doc, line, 105 + doc.getTextWidth(line) / 2, y);
            else doc.text(line, 105, y, { align: 'center' });
        });

        // Generate filename
        const filename = `order-receipt-${orderData.orderId}-${new Date().toISOString().split('T')[0]}.pdf`;

        // Save the PDF
        doc.save(filename);
    } catch (error) {
        throw error;
    }
};

export const generateOrderReceiptFromProcessedOrder = async (
    order: ReceiptOrder,
    locale?: string
): Promise<void> => {
    try {
        // Extract unit price from total price and quantity
        const totalPrice = parseFloat(order.value.replace('$', ''));
        const unitPrice = totalPrice / order.quantity;

        // Extract customer information from the original order
        let customerName = '';
        let customerEmail = '';
        let customerPhone = '';

        // Check if user data is available in the order
        if (order?.Customer) {
            // User data is directly available in the order
            customerName = order.Customer.username || '';
            customerEmail = order.Customer.email || '';
            customerPhone = order.Customer.phone_number || '';
        } else if (order?.users_id) {
            // Fallback: if no user data, show user ID
            customerName = `${locale === 'ar' ? 'رقم المستخدم' : 'User ID'}: ${order.users_id}`;
        }

        const receiptData: OrderReceiptData = {
            orderId: order.id,
            orderDate: order.date.split('T')[0],
            status: orderStatusLabel(order, locale),
            productName: order.title.split(' | ')[0] || `${locale === 'ar' ? 'منتج غير معروف' : 'Unknown Product'}`,
            productVariation: order.title.split(' | ')[1] || `${locale === 'ar' ? 'قياسي' : 'Standard'}`,
            quantity: order.quantity,
            unitPrice: unitPrice,
            totalPrice: totalPrice,
            // The PDF font has no glyph for the characters that keep a value in one piece.
            recipientInfo: order.recipient_info.replace(/[\u2066-\u2069]/g, ''),
            Customer: {
                username: customerName,
                email: customerEmail,
                phone_number: customerPhone,
            }
        };

        await generateOrderReceipt(receiptData, locale);
    } catch (error) {
        console.error('Error generating PDF receipt:', error);
        throw error;
    }
};

export const generateBulkOrderReceipts = async (orders: ReceiptOrder[]): Promise<void> => {
    try {
        for (let i = 0; i < orders.length; i++) {
            const order = orders[i];
            // Add a small delay to prevent browser from blocking multiple downloads
            await new Promise(resolve => setTimeout(resolve, i * 200));
            await generateOrderReceiptFromProcessedOrder(order, (order?.locale || undefined));
        }
    } catch (error) {
        console.error('Error generating bulk PDF receipts:', error);
        throw error;
    }
};
