import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Keyboard } from '@capacitor/keyboard';
import { Network } from '@capacitor/network';

export function isNativeAndroid(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function hideNativeSplash(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await SplashScreen.hide();
  } catch {
    // Ignore when splash is already hidden
  }
}

export async function syncNativeStatusBar(theme: 'dark' | 'light'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    if (isNativeAndroid()) {
      await StatusBar.setBackgroundColor({
        color: theme === 'dark' ? '#0B1120' : '#F8FAFC',
      });
    }
  } catch {
    // Safe fallback if status bar plugin is unavailable
  }
}

/**
 * Registers Android hardware back button, native network bridge, and keyboard focus scrolling.
 * Returns a cleanup function that removes all native listeners on unmount.
 */
export function registerNativeLifecycleHandlers(options: {
  onBackButton: () => boolean;
  onNetworkChange?: (connected: boolean) => void;
}): () => void {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  const removers: Array<Promise<{ remove: () => Promise<void> }>> = [];

  removers.push(
    CapApp.addListener('backButton', ({ canGoBack }) => {
      const handled = options.onBackButton();
      if (handled) return;
      if (canGoBack) {
        window.history.back();
        return;
      }
      CapApp.exitApp();
    })
  );

  removers.push(
    Network.addListener('networkStatusChange', (status) => {
      options.onNetworkChange?.(status.connected);
      window.dispatchEvent(new Event(status.connected ? 'online' : 'offline'));
    })
  );

  // Ensure focused input fields smoothly scroll into view above Android software keyboard
  removers.push(
    Keyboard.addListener('keyboardDidShow', () => {
      const active = document.activeElement as HTMLElement | null;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
        setTimeout(() => {
          active.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
      }
    })
  );

  return () => {
    for (const p of removers) {
      p.then((handle) => handle.remove()).catch(() => {});
    }
  };
}
