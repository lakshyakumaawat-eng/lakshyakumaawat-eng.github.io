// Keep core portfolio navigation independent of the animated hero and audio.
(() => {
  const photo = document.getElementById('photo');
  const enlarged = document.getElementById('enlarged');
  const caption = document.getElementById('caption');
  const fullImage = document.getElementById('full-image');
  const display = document.querySelector('.display');
  const screens = [...document.querySelectorAll('[data-screen]')];
  const openPhoto = (url, label) => {
    if (typeof photo.showModal !== 'function') {
      window.location.assign(url);
      return;
    }
    caption.textContent = label;
    enlarged.alt = label;
    enlarged.src = url;
    fullImage.href = url;
    if (!photo.open) photo.showModal();
  };
  document.querySelectorAll('[data-photo]').forEach(item => {
    item.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPhoto(item.getAttribute('href') || 'work/' + item.dataset.photo + '.webp', item.dataset.caption);
    });
  });
  screens.forEach(screen => {
    screen.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const url = screen.getAttribute('href');
      const label = screen.textContent.trim() + ' · Modern Group of Education';
      screens.forEach(item => item === screen ? item.setAttribute('aria-current', 'true') : item.removeAttribute('aria-current'));
      display.href = url;
      display.dataset.caption = label;
      display.setAttribute('aria-label', 'Enlarge ' + label);
      const image = display.querySelector('img');
      image.src = url;
      image.alt = label;
      openPhoto(url, label);
    });
  });
  document.querySelectorAll('[data-about]').forEach(button => {
    button.addEventListener('click', () => document.getElementById('about').showModal());
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.querySelector('.close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
  });
  document.querySelectorAll('.proof a,.caption a').forEach(link => {
    link.target = '_blank';
    link.rel = 'noopener';
  });
})();
