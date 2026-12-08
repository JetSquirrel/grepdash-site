/* Shared chrome for the hand-authored pages: the language menu closes on an
 * outside click or Escape, and the download buttons point at the package for
 * the reader's system. No network requests, no storage. The version is
 * written in by scripts/build.sh from the latest GrepDash release. */
(() => {
  const menu = document.querySelector('.lang-switch');
  if (menu) {
    const summary = menu.querySelector('summary');
    document.addEventListener('click', (event) => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !menu.open) return;
      menu.open = false;
      summary?.focus();
    });
  }

  const version = '{{VERSION}}';
  if (version.startsWith('{{')) return; // Not built: keep the release page links.
  const zh = document.documentElement.lang.startsWith('zh');
  const ua = navigator.userAgent;
  const platform = navigator.userAgentData?.platform ?? navigator.platform ?? '';
  // Phones and tablets get the releases page; there is no mobile build.
  if (/Android|iPhone|iPad|iPod/i.test(ua) || (/Mac/.test(platform) && navigator.maxTouchPoints > 1)) return;
  const os = /Win/i.test(platform) ? 'windows' : /Mac/i.test(platform) ? 'macos' : /Linux/i.test(platform) ? 'linux' : '';
  if (!os) return;
  const asset = {
    windows: ['windows-x86_64.zip', 'Windows', zh ? 'Windows x86-64 便携版 ZIP' : 'Windows x86-64, a portable ZIP'],
    macos: ['macos-arm64.zip', 'macOS', zh ? 'Apple 芯片 Mac' : 'Apple silicon Macs'],
    linux: ['linux-x86_64.tar.gz', 'Linux', zh ? 'Linux x86-64 压缩包' : 'Linux x86-64, a tarball'],
  }[os];
  const href = `https://github.com/JetSquirrel/GrepDash/releases/download/v${version}/GrepDash-${version}-${asset[0]}`;
  for (const link of document.querySelectorAll('[data-download]')) {
    link.href = href;
    const label = link.querySelector('[data-download-label]');
    if (label) label.textContent = zh ? `下载 ${asset[1]} 版` : `Download for ${asset[1]}`;
  }
  const note = document.querySelector('[data-download-note]');
  if (note) note.textContent = zh ? `${version} 版，适用于 ${asset[2]}。` : `Version ${version} for ${asset[2]}.`;
})();
