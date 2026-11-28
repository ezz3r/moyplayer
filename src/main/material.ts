/** Mica as a window background material exists since Windows 11 22H2 (build 22621). */
export function supportsMica(platform: string, release: string): boolean {
  return platform === 'win32' && Number(release.split('.')[2]) >= 22621
}
