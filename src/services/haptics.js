import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

class HapticsService {
  constructor() {
    this.enabled = true;
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
  }

  async tap() {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await Haptics.impact({ style: ImpactStyle.Light });
      } catch {}
    } else if (navigator.vibrate) {
      navigator.vibrate(12);
    }
  }

  async bottleComplete() {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await Haptics.impact({ style: ImpactStyle.Medium });
      } catch {}
    } else if (navigator.vibrate) {
      navigator.vibrate([20, 30, 30]);
    }
  }

  async warning() {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await Haptics.notification({ type: NotificationType.Warning });
      } catch {}
    } else if (navigator.vibrate) {
      navigator.vibrate([35, 30, 35]);
    }
  }

  async success() {
    if (!this.enabled) return;
    if (Capacitor.isNativePlatform()) {
      try {
        await Haptics.notification({ type: NotificationType.Success });
      } catch {}
    } else if (navigator.vibrate) {
      navigator.vibrate([25, 40, 45]);
    }
  }

  async win() {
    return this.success();
  }
}

export const haptics = new HapticsService();
