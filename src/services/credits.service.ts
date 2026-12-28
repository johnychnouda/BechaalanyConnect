import { useCreditsStore } from '@/store/credits.store';
import { useNotificationStore } from '@/store/notification.store';
import { formatAmount, formatPrice } from '@/utils/money';
import { isolate } from '@/utils/bidi';

export class CreditsService {
  private static instance: CreditsService;
  private processedRequests: Set<string> = new Set(); // Track processed request IDs
  
  public static getInstance(): CreditsService {
    if (!CreditsService.instance) {
      CreditsService.instance = new CreditsService();
    }
    return CreditsService.instance;
  }

  /**
   * Add a pending credit request that will be reflected in the UI
   */
  public addPendingRequest(requestId: string, amount: number, locale?: string): void {
    const { addPendingRequest } = useCreditsStore.getState();
    const { addNotification } = useNotificationStore.getState();
    
    addPendingRequest({ id: requestId, amount });
    
    const ar = locale === 'ar';
    addNotification({
      status: 'pending',
      title: ar ? 'طلب الرصيد قيد المراجعة' : 'Credit request under review',
      description: ar
        ? `استلمنا طلبك بقيمة ${isolate(formatPrice(amount))}. يُضاف الرصيد بعد تأكيد الدفعة.`
        : `We received your request for ${formatPrice(amount)}. The credits are added once we confirm the payment.`,
      date: new Date().toISOString(),
      readStatus: 'unread',
      type: 'credit',
      amount: amount,
      request_id: requestId,
      href: '/account-dashboard/my-payments',
    });
  }

  /**
   * Mark a credit request as approved and update balance
   */
  public approveCreditRequest(requestId: string, amount?: number): void {
    try {
      if (!requestId || typeof requestId !== 'string') {
        console.error('Invalid request ID for credit approval:', requestId);
        return;
      }

      // Prevent duplicate processing of the same request
      if (this.processedRequests.has(requestId)) {
        console.log('Credit request already processed, skipping:', requestId);
        return;
      }

      // Mark as processed immediately to prevent race conditions
      this.processedRequests.add(requestId);

      const { approvePendingRequest, updateBalance } = useCreditsStore.getState();
      const { addNotification } = useNotificationStore.getState();
      
      const credits = useCreditsStore.getState();
      const pendingRequest = credits.pendingRequests.find(r => r.id === requestId);
      
      // Use the amount from the notification if provided, otherwise use pending request amount
      const creditAmount = amount || pendingRequest?.amount || 0;
      
      if (creditAmount <= 0) {
        console.error('Invalid credit amount for approval:', creditAmount);
        return;
      }
      
      // If we have a pending request, use the store method to move it to balance
      if (pendingRequest) {
        approvePendingRequest(requestId);
      } else {
        // If no pending request found (maybe from external approval), directly add to balance
        updateBalance(creditAmount);
      }
      
      // Add approval notification
      addNotification({
        status: 'success',
        title: 'Credit Request Approved',
        description: `Great news! Your credit request has been approved and $${formatAmount(creditAmount)} has been added to your balance.`,
        date: new Date().toISOString(),
        readStatus: 'unread',
        type: 'credit',
        amount: creditAmount,
        request_id: requestId,
      });
      
      console.log(`✅ Credit approved: $${creditAmount} added to balance for request ${requestId}`);
    } catch (error) {
      console.error('Error approving credit request:', error, { requestId, amount });
      // Remove from processed set if there was an error, so it can be retried
      this.processedRequests.delete(requestId);
    }
  }

  /**
   * Mark a credit request as rejected
   */
  public rejectCreditRequest(requestId: string): void {
    const { rejectPendingRequest } = useCreditsStore.getState();
    const { addNotification } = useNotificationStore.getState();
    
    const credits = useCreditsStore.getState();
    const pendingRequest = credits.pendingRequests.find(r => r.id === requestId);
    
    rejectPendingRequest(requestId);
    
    // Add rejection notification
    addNotification({
      status: 'rejected',
      title: 'Credit Request Rejected',
      description: `We're sorry, but your credit request for $${formatAmount(pendingRequest?.amount)} has been rejected. Please check your payment details or contact support for assistance.`,
      date: new Date().toISOString(),
      readStatus: 'unread',
      type: 'credit',
      amount: pendingRequest?.amount || 0,
      request_id: requestId,
    });
    
    // Optional: Keep toast for immediate feedback (can be removed if you prefer notifications only)
    // toast.error('Credit request was rejected. Please contact support if you have questions.');
  }

  /**
   * Update balance directly (for manual corrections or external updates)
   */
  public updateBalance(newBalance: number): void {
    const { setBalance } = useCreditsStore.getState();
    setBalance(newBalance);
  }

  /**
   * Refresh balance from user session data
   */
  public syncBalanceFromSession(sessionBalance: number): void {
    const { setBalance } = useCreditsStore.getState();
    setBalance(sessionBalance);
  }

  /**
   * Add to existing balance (for immediate credits)
   */
  public addToBalance(amount: number): void {
    const { updateBalance } = useCreditsStore.getState();
    const { addNotification } = useNotificationStore.getState();
    
    updateBalance(amount);
    
    // Add credit addition notification
    addNotification({
      status: 'success',
      title: 'Credits Added',
      description: `$${formatAmount(amount)} has been successfully added to your balance!`,
      date: new Date().toISOString(),
      readStatus: 'unread',
      type: 'credit',
      amount: amount,
    });
    
    // Optional: Keep toast for immediate feedback (can be removed if you prefer notifications only)
    // toast.success(`$${amount} has been added to your balance!`);
  }

  /**
   * Take a placed order off the balance on screen and announce it. The order itself is only
   * placed at this point, so nothing here says it is completed.
   */
  public deductFromBalance(amount: number, notice: { title: string; description: string; href?: string }): void {
    useCreditsStore.getState().updateBalance(-amount);
    useNotificationStore.getState().addNotification({
      ...notice,
      status: 'pending',
      date: new Date().toISOString(),
      readStatus: 'unread',
      type: 'order',
      amount: -amount,
    });
  }

  /**
   * Check if user has sufficient balance for a purchase
   */
  public hasSufficientBalance(requiredAmount: number): boolean {
    const { balance } = useCreditsStore.getState();
    return balance >= requiredAmount;
  }

  /**
   * Get current balance including pending amounts
   */
  public getProjectedBalance(): number {
    const { getProjectedBalance } = useCreditsStore.getState();
    return getProjectedBalance();
  }

  /**
   * Clean up old processed requests to prevent memory leaks
   */
  public cleanupProcessedRequests(): void {
    // Keep only the last 50 processed requests
    if (this.processedRequests.size > 100) {
      const array = Array.from(this.processedRequests);
      const keep = array.slice(-50);
      this.processedRequests = new Set(keep);
      console.log('Cleaned up old processed credit requests');
    }
  }

  /**
   * Clear all processed requests (useful for logout)
   */
  public clearProcessedRequests(): void {
    this.processedRequests.clear();
  }
}

// Export singleton instance
export const creditsService = CreditsService.getInstance();

// Cleanup processed requests every 10 minutes
if (typeof window !== 'undefined') {
  setInterval(() => {
    creditsService.cleanupProcessedRequests();
  }, 10 * 60 * 1000);
}

// Export convenient hooks for components
export const useCreditOperations = () => {
  return {
    addPendingRequest: creditsService.addPendingRequest.bind(creditsService),
    approveCreditRequest: creditsService.approveCreditRequest.bind(creditsService),
    rejectCreditRequest: creditsService.rejectCreditRequest.bind(creditsService),
    updateBalance: creditsService.updateBalance.bind(creditsService),
    syncBalanceFromSession: creditsService.syncBalanceFromSession.bind(creditsService),
    addToBalance: creditsService.addToBalance.bind(creditsService),
    deductFromBalance: creditsService.deductFromBalance.bind(creditsService),
    hasSufficientBalance: creditsService.hasSufficientBalance.bind(creditsService),
    getProjectedBalance: creditsService.getProjectedBalance.bind(creditsService),
  };
};
