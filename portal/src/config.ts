/**

 *


 */

// STRIPPED
const DEFAULT_ENTERPRISE = import.meta.env.VITE_FEATURE_ENTERPRISE === 'true';

export function isEnterprise(): boolean {
  // STRIPPED
  if (typeof window !== 'undefined' && '__FEATURE_ENTERPRISE__' in window) {
    return (window as any).__FEATURE_ENTERPRISE__ === true;
  }
  return DEFAULT_ENTERPRISE;
}
