import { CONFIG } from '../config.js';

const isTouch = window.matchMedia('(pointer: coarse)').matches;
const isSmall = window.innerWidth < 768;
const isMobile = isTouch || isSmall;

export const quality = {
  isMobile,
  particleCount: isMobile ? CONFIG.particles.countMobile : CONFIG.particles.countDesktop,
  snowCount: isMobile ? CONFIG.snow.countMobile : CONFIG.snow.countDesktop,
  bokehCount: isMobile ? CONFIG.snow.bokeh.countMobile : CONFIG.snow.bokeh.countDesktop,
  updraftCount: isMobile ? 900 : 2400,
  starCount: isMobile ? 650 : 1500,
  maxDPR: isMobile ? 1.25 : 2,
  // 后处理单独降一档分辨率：泛光是多趟 downsample，最贵的就是它，
  // 场景整体在 0.85 倍分辨率里渲染再放大，肉眼几乎看不出，但省掉一大截填充率
  composerScale: isMobile ? 0.85 : 1,
  bloom: true,
  // 半径收得很紧、阈值抬得较高：泛光只贴着真正过曝的那几个点，
  // 一旦铺开就会把灯带糊成一团白、把夜空压灰
  bloomStrength: isMobile ? 0.22 : 0.3,
  bloomRadius: isMobile ? 0.13 : 0.17,
  bloomThreshold: isMobile ? 1.9 : 1.8,
  pointSize: isMobile ? 0.16 : 0.14,
  // 移动端粒子数只有桌面 4 成，叠加密度不够、树身发虚，
  // 靠单点亮度补回来，否则移动端的树只剩几根亮灯带
  brightBoost: isMobile ? 1.22 : 1.0,
};

export function maxDPR() {
  return Math.min(window.devicePixelRatio || 1, quality.maxDPR);
}
