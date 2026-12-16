(function () {
  var root = document.documentElement, btn = document.getElementById('theme');
  function label() { if (btn) btn.textContent = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode'; }
  label();
  if (btn) btn.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    label();
  });
})();
