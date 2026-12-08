import { Capacitor } from '@capacitor/core';
import { cloudApi } from './api.js';

/**
 * Secure Google Pay (GPay) Payment Service:
 * - NEVER grants free unpaid coins or free passes!
 * - Only credits a real-money purchase AFTER Google Pay returns a real tokenized payment payload
 *   AND the backend /api/payments/checkout.php verifies the gateway capture.
 * - If Google Pay Live Gateway is not configured or the user cancels/is offline, returns an honest
 *   error without granting any coins.
 */
class PaymentService {
  constructor() {
    this.gpayEnabled = true;
    this.environment = 'TEST';
    this.merchantId = '';
    this.merchantName = 'ColorDrop Studio';
    this.gatewayName = '';
    this.gatewayMerchantId = '';
    this.sdkPromise = null;
  }

  configure(cfg = {}) {
    if (typeof cfg.gpay_enabled === 'boolean') this.gpayEnabled = cfg.gpay_enabled;
    if (cfg.gpay_environment === 'PRODUCTION' || cfg.gpay_environment === 'TEST') {
      this.environment = cfg.gpay_environment;
    }
    if (cfg.gpay_merchant_id) this.merchantId = cfg.gpay_merchant_id;
    if (cfg.gpay_merchant_name) this.merchantName = cfg.gpay_merchant_name;
    if (cfg.gpay_gateway_name) this.gatewayName = cfg.gpay_gateway_name;
    if (cfg.gpay_gateway_merchant_id) this.gatewayMerchantId = cfg.gpay_gateway_merchant_id;
  }

  loadGooglePaySdk() {
    if (Capacitor.isNativePlatform()) return Promise.resolve(null);
    if (typeof window === 'undefined' || !navigator.onLine) return Promise.resolve(null);
    if (window.google?.payments?.api?.PaymentsClient) {
      return Promise.resolve(window.google.payments.api);
    }
    if (this.sdkPromise) return this.sdkPromise;

    this.sdkPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://pay.google.com/gp/p/js/pay.js';
      s.async = true;
      s.onload = () => resolve(window.google?.payments?.api || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
      setTimeout(() => resolve(window.google?.payments?.api || null), 3500);
    });
    return this.sdkPromise;
  }

  async purchaseWithGooglePay({ productId, productName, amountUsd, state }) {
    if (!this.gpayEnabled) {
      return { ok: false, error: 'Google Pay is currently disabled.' };
    }
    if (!navigator.onLine) {
      return { ok: false, error: 'Internet connection required to complete Google Pay checkout.' };
    }
    if (this.environment !== 'PRODUCTION' || !this.gatewayName || !this.gatewayMerchantId) {
      return {
        ok: false,
        error: 'Google Pay live billing is not yet activated. Configure a live Gateway in Admin Panel → Payments & GPay, or earn & spend Coins!',
      };
    }

    if (Capacitor.isNativePlatform()) {
      return {
        ok: false,
        error: 'Google Play Billing requires a published Play Console release with active SKU products.',
      };
    }

    if (window.location.protocol !== 'https:') {
      return {
        ok: false,
        error: 'Google Pay requires a live HTTPS domain (https://colordrop.rakibalom.com).',
      };
    }

    const gpApi = await this.loadGooglePaySdk();
    if (!gpApi) {
      return { ok: false, error: 'Google Pay SDK unavailable on this browser.' };
    }

    try {
      const client = new gpApi.PaymentsClient({ environment: 'PRODUCTION' });
      const paymentMethods = [
        {
          type: 'CARD',
          parameters: {
            allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
            allowedCardNetworks: ['VISA', 'MASTERCARD', 'AMEX'],
          },
          tokenizationSpecification: {
            type: 'PAYMENT_GATEWAY',
            parameters: {
              gateway: this.gatewayName,
              gatewayMerchantId: this.gatewayMerchantId,
            },
          },
        },
      ];

      const ready = await client.isReadyToPay({
        apiVersion: 2,
        apiVersionMinor: 0,
        allowedPaymentMethods: paymentMethods,
      });
      if (!ready?.result) {
        return { ok: false, error: 'No eligible Google Pay payment method found on this device.' };
      }

      const paymentData = await client.loadPaymentData({
        apiVersion: 2,
        apiVersionMinor: 0,
        allowedPaymentMethods: paymentMethods,
        merchantInfo: {
          merchantId: this.merchantId,
          merchantName: this.merchantName,
        },
        transactionInfo: {
          totalPriceStatus: 'FINAL',
          totalPriceLabel: productName,
          totalPrice: Number(amountUsd).toFixed(2),
          currencyCode: 'USD',
          countryCode: 'US',
        },
      });

      const rawToken = paymentData?.paymentMethodData?.tokenizationData?.token || '';
      if (!rawToken) {
        return { ok: false, error: 'Payment was not authorized by Google Pay.' };
      }

      // Send real Google Pay cryptographic token to backend for strict server verification!
      const res = await cloudApi.checkoutStoreProduct({
        productId,
        paymentMethod: 'gpay',
        paymentToken: rawToken,
        state,
      });

      if (res.ok && res.data) {
        return { ok: true, data: res.data };
      }
      return { ok: false, error: res.data?.message || res.error || 'Payment verification declined.' };
    } catch (err) {
      if (err?.statusCode === 'CANCELED') {
        return { ok: false, cancelled: true, error: 'Google Pay checkout cancelled.' };
      }
      return { ok: false, error: err?.statusMessage || 'Google Pay checkout could not complete.' };
    }
  }
}

export const payments = new PaymentService();
