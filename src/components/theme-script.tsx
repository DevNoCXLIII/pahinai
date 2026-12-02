const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem("pahinai-theme");
    var dark = stored === "dark" || (!stored && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.classList.toggle("dark", dark);
  } catch (_) {}
})();
`;

export function ThemeScript() {
  return (
    <script
      // biome-ignore lint/security/noDangerouslySetInnerHtml: static theme bootstrap
      dangerouslySetInnerHTML={{ __html: themeScript }}
    />
  );
}
