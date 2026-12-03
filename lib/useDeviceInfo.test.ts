import { describe, expect, it } from 'vitest';
import { detectDevice, type DeviceSignals } from './useDeviceInfo';

const UA = {
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  pixel:
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  galaxyTab:
    'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  ipadOs:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  macChrome:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  windows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
};

const sig = (o: Partial<DeviceSignals>): DeviceSignals => ({
  userAgent: UA.macChrome,
  maxTouchPoints: 0,
  screenW: 1728,
  screenH: 1117,
  viewW: 1400,
  viewH: 900,
  ...o,
});

describe('detectDevice', () => {
  it('iPhone held upright', () => {
    expect(
      detectDevice(
        sig({
          userAgent: UA.iphone,
          maxTouchPoints: 5,
          screenW: 393,
          screenH: 852,
          viewW: 393,
          viewH: 659,
          orientationType: 'portrait-primary',
        }),
      ),
    ).toEqual({ device: 'phone', orientation: 'portrait' });
  });
  it('iPhone turned sideways', () => {
    expect(
      detectDevice(
        sig({
          userAgent: UA.iphone,
          maxTouchPoints: 5,
          screenW: 393,
          screenH: 852,
          viewW: 852,
          viewH: 300,
          orientationType: 'landscape-primary',
        }),
      ),
    ).toEqual({ device: 'phone', orientation: 'landscape' });
  });
  it('Android phone (Chrome says mobile)', () => {
    expect(
      detectDevice(
        sig({
          userAgent: UA.pixel,
          uaMobile: true,
          maxTouchPoints: 5,
          screenW: 412,
          screenH: 915,
          viewW: 412,
          viewH: 800,
          orientationType: 'portrait-primary',
        }),
      ),
    ).toEqual({ device: 'phone', orientation: 'portrait' });
  });
  it('Android tablet', () => {
    expect(
      detectDevice(
        sig({
          userAgent: UA.galaxyTab,
          uaMobile: false,
          maxTouchPoints: 10,
          screenW: 800,
          screenH: 1280,
          viewW: 1280,
          viewH: 740,
          orientationType: 'landscape-primary',
        }),
      ),
    ).toEqual({ device: 'tablet', orientation: 'landscape' });
  });
  it('iPad (iPadOS pretends to be a Mac, but has a touchscreen)', () => {
    expect(
      detectDevice(
        sig({
          userAgent: UA.ipadOs,
          maxTouchPoints: 5,
          screenW: 820,
          screenH: 1180,
          viewW: 820,
          viewH: 1100,
          orientationType: 'portrait-primary',
        }),
      ),
    ).toEqual({ device: 'tablet', orientation: 'portrait' });
  });
  it('real Mac stays a computer', () => {
    expect(detectDevice(sig({ userAgent: UA.ipadOs, maxTouchPoints: 0 }))).toEqual({
      device: 'desktop',
      orientation: 'landscape',
    });
  });
  it('Windows laptop with a touchscreen is still a computer', () => {
    expect(
      detectDevice(
        sig({ userAgent: UA.windows, maxTouchPoints: 10, screenW: 1920, screenH: 1080 }),
      ),
    ).toEqual({ device: 'desktop', orientation: 'landscape' });
  });
  it('computer with a tall window reports portrait (the bridge keeps computers wide anyway)', () => {
    expect(detectDevice(sig({ viewW: 700, viewH: 1000 }))).toEqual({
      device: 'desktop',
      orientation: 'portrait',
    });
  });
  it('phone browser without screen.orientation falls back to the window shape', () => {
    expect(
      detectDevice(
        sig({
          userAgent: UA.iphone,
          maxTouchPoints: 5,
          screenW: 375,
          screenH: 667,
          viewW: 667,
          viewH: 320,
        }),
      ),
    ).toEqual({ device: 'phone', orientation: 'landscape' });
  });
});
