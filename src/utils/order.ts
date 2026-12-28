import { isolate } from '@/utils/bidi';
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
  const delivery = deliveryStatusOf(order);
  // 'accepted' is shown as delivered (green tick, codes). An approved order the supplier has
  // not delivered yet stays in progress.
  const status: 'accepted' | 'rejected' | 'pending' =
    delivery === 'delivered' ? 'accepted' : delivery === 'rejected' ? 'rejected' : 'pending';

  const title = `${order.product_variation.product.name} | ${order.product_variation.name}`;
  const value = `$${formatAmount(order.total_price)}`;

  const recipient_info = recipientInfo(order, locale);

  return {
    id: order.id,
    status,
    processing: delivery === 'processing',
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
 * Where an order stands for the customer. The API sends `delivery_status`; an older reply
 * without it falls back to the admin status.
 */
export function deliveryStatusOf(order: Pick<Order, 'statuses_id' | 'delivery_status'>): 'pending' | 'processing' | 'delivered' | 'rejected' {
  if (order.delivery_status) return order.delivery_status;
  if (order.statuses_id === 1) return 'delivered';
  if (order.statuses_id === 2) return 'rejected';
  return 'pending';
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
      .map((row) => `${row.label?.[ar ? 'ar' : 'en'] ?? row.label?.en ?? ''}: ${isolate(row.kind === 'phone' ? formatLebanesePhone(row.value) : row.kind === 'amount' ? `$${row.value}` : row.value)}`)
      .join(' · ');
  }
  if (order.recipient_user) return `${ar ? 'معرف المستخدم' : 'User ID'}: ${isolate(order.recipient_user)}`;
  if (order.recipient_phone_number) return `${ar ? 'الهاتف' : 'Phone'}: ${isolate(formatLebanesePhone(order.recipient_phone_number))}`;

  return '';
}
