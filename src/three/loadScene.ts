/** The 3D scenes are their own chunks; the boot screen preloads them. */
export const loadScene = () => import('./DressingScene')
export const loadRunway = () => import('./RunwayScene')
export const preloadScenes = () => Promise.all([loadScene(), loadRunway()])
