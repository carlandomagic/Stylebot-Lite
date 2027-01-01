// Paint the editor background before its stylesheet is displayed.
if (new URLSearchParams(location.search).get('theme') === 'dark') {
  document.documentElement.classList.add('theme-dark');
}
