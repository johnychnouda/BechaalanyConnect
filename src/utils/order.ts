import { Order } from '@/context/AuthContext';
import { ProcessedOrder } from '@/components/dashboard/orderRow';
import { formatAmount } from '@/utils/money';
import { formatLebanesePhone } from '@/utils/lebanese-phone';

/**
 * Maps a raw API order onto the shape My Orders and the order detail page both render.
 *
 * Shared so the status-id mapping and recipient-info formatting live in exactly one
 * place — my-orders.tsx and the order detail page need the identical transform, and a
 * second copy is how the two pages would eventually disagree on what "pending" means.
 */
export function toProcessedOrder(order: Order, locale: string = 'en'): ProcessedOrder {
  let status: 'accepted' | 'rejected' | 'pending' = 'pending';
  if (order.statuses_id === 1) status = 'accepted';
  else if (order.statuses_id === 2) status = 'rejected';
  else if (order.statuses_id === 3) status = 'pending';

  const title = `${order.product_variation.product.name} | ${order.product_variation.name}`;
  const value = `$${formatAmount(order.total_price)}`;

  const recipient_info = recipientInfo(order, locale);

  return {
    id: order.id,
    status,
    title,
    value,
    date: order.created_at,
    quantity: order.quantity,
    recipient_info,
    Customer: {
      username: order.users.username,
      email: order.users.email,
      phone_number: order.users.phone_number,
      country: order.users.country,
      business_location: order.users.business_location,
      business_name: order.users.business_name,
    },
    code: order?.code,
  };
}

/**
 * "User ID: 123" / "WhatsApp number: +9613123456", in the visitor's language. Uses what the
 * order recorded at checkout when it has it, and falls back to the two legacy columns for
 * orders placed before that (which used to be hardcoded English).
 */
export function recipientInfo(order: Order, locale: string = 'en'): string {
  const ar = locale === 'ar';

  if (order.recipient_inputs && order.recipient_inputs.length > 0) {
    return order.recipient_inputs
      .map((row) => `${row.label?.[ar ? 'ar' : 'en'] ?? row.label?.en ?? ''}: ${row.kind === 'phone' ? formatLebanesePhone(row.value) : row.kind === 'amount' ? `$${row.value}` : row.value}`)
      .join(' · ');
  }
  if (order.recipient_user) return `${ar ? 'معرف المستخدم' : 'User ID'}: ${order.recipient_user}`;
  if (order.recipient_phone_number) return `${ar ? 'الهاتف' : 'Phone'}: ${formatLebanesePhone(order.recipient_phone_number)}`;

  return '';
}
