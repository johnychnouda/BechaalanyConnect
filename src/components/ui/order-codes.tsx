import React, { useState } from 'react';

interface OrderCodesProps {
    htmlContent: string;
    className?: string;
    locale: string;
}

// Marker written by the backend (UsharezConnector::NOTE_TEXT_1323) after the
// admin number a usharez quota customer must text to 1323. The backend does not
// know the customer's language, so the instruction itself lives here.
const NOTE_TEXT_1323 = 'usharez-text-1323';

const OrderCodes: React.FC<OrderCodesProps> = ({ htmlContent, className = "" ,locale = 'en'}) => {
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    // Parse HTML content: <li> items are copyable codes, <p> items are notes.
    const parse = (html: string): { codes: string[]; notes: string[] } => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        const codes = Array.from(doc.querySelectorAll('li')).map(li => li.textContent?.trim() || '');
        const notes = Array.from(doc.querySelectorAll('p'))
            .map(p => p.getAttribute('data-note') === NOTE_TEXT_1323
                ? (locale === 'en'
                    ? 'Send this number by SMS to 1323 to receive your bundle.'
                    : 'أرسل هذا الرقم برسالة نصية إلى 1323 لاستلام باقتك.')
                : p.textContent?.trim() || '')
            .filter(Boolean);
        return { codes, notes };
    };

    const copyToClipboard = async (code: string) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopiedCode(code);
            // Reset the copied state after 2 seconds
            setTimeout(() => setCopiedCode(null), 2000);
        } catch (err) {
            console.error('Failed to copy code:', err);
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = code;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            setCopiedCode(code);
            setTimeout(() => setCopiedCode(null), 2000);
        }
    };

    const { codes, notes } = parse(htmlContent);

    if (codes.length === 0) {
        return null;
    }

    return (
        <div className={className}>
            <h2>{locale === 'en' ? 'Codes :' : 'الرموز :'}</h2>
            <ul className="space-y-2">
                {codes.map((code, index) => (
                    <li key={index} className="flex items-center justify-between">
                        <span className="font-mono text-sm text-[#070707] dark:text-white bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded flex-1 me-2">
                            {code}
                        </span>
                        <button
                            onClick={() => copyToClipboard(code)}
                            className={`
                flex items-center justify-center w-11 h-11 shrink-0 rounded-md transition-all duration-200
                ${copiedCode === code
                                    ? 'bg-green-500 text-white'
                                    : 'bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white'
                                }
                opacity-100
              `}
                            aria-label={locale === "en" ? `Copy code ${code}` : `نسخ الرمز ${code}`}
                            title={locale === "en" ? (copiedCode === code ? "Copied" : "Copy code") : (copiedCode === code ? "تم النسخ" : "نسخ الرمز")}
                        >
                            {copiedCode === code ? (
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            ) : (
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" strokeLinecap="round" strokeLinejoin="round" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            )}
                        </button>
                    </li>
                ))}
            </ul>
            {notes.map((note, index) => (
                <p key={index} className="mt-2 text-sm">
                    {note}
                </p>
            ))}
        </div>
    );
};

export default OrderCodes;
