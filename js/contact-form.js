(() => {
  const form = document.querySelector('#contact-form');
  if (!form) return;

  const projectSelect = form.querySelector('select[name="Proyecto"]');
  const requestedProject = new URLSearchParams(window.location.search).get('proyecto');
  const trialRequest = requestedProject === 'dia-del-novio';
  const projectOptions = {
    invitacion: 'Una invitación digital',
    'flores-amarillas': 'Flores amarillas',
    'flores-para-ti': 'Flores para ti',
    'hot-wheels': 'Hot Wheels — Entrega especial',
    'museo-nosotros': 'El Museo de Nosotros',
    'temporadas-nosotros': 'Temporadas de Nosotros',
    'our-stars': 'Nuestras Estrellas',
    'nuestro-wrapped': 'Nuestro Wrapped',
    'calendario-adviento': 'Calendario de Adviento',
    'isla-de-dos': 'Isla de Dos',
    'historia-dia-del-novio': 'Día del Novio — Regalo digital',
    'experiencia-digital': 'Un regalo digital',
    'dia-del-novio': 'Día del Novio — Prueba gratis'
  };
  if (projectOptions[requestedProject]) projectSelect.value = projectOptions[requestedProject];

  const button = form.querySelector('.form-submit');
  if (trialRequest) {
    document.querySelector('.inquiry-card h2').textContent = 'Solicita tu prueba gratis de Día del Novio.';
    projectSelect.replaceChildren(new Option(projectOptions['dia-del-novio'], projectOptions['dia-del-novio'], true, true));
    form.querySelector('[name="Mensaje"]').value = 'Quiero mi prueba gratis de Día del Novio. Página de referencia: https://dia-del-novio.rotfstudio.com/bienvenida/dist/';
    button.textContent = 'Solicitar mi prueba gratis';
    form.querySelector('.contact-attachments').hidden = true;
  }
  const status = form.querySelector('.form-status');
  const originalLabel = button.innerHTML;
  const fileInput = form.querySelector('#contact-files');
  const fileList = form.querySelector('.contact-file-list');
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  let uploadsReady = false;
  let selectedFiles = [];
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'];

  const renderFiles = () => {
    fileList.replaceChildren();
    selectedFiles.forEach((file, index) => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      name.textContent = `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Quitar';
      remove.setAttribute('aria-label', `Quitar ${file.name}`);
      remove.addEventListener('click', () => {
        selectedFiles.splice(index, 1);
        renderFiles();
      });
      item.append(name, remove);
      fileList.append(item);
    });
  };

  fileInput.addEventListener('change', () => {
    const files = [...selectedFiles, ...fileInput.files];
    fileInput.value = '';
    const invalid = files.length > 3 || files.some(file => !allowedTypes.includes(file.type) || !file.size || file.size > 20 * 1024 * 1024) || files.reduce((sum, file) => sum + file.size, 0) > 30 * 1024 * 1024;
    if (invalid) {
      status.className = 'form-status error';
      status.textContent = 'Elige hasta 3 imágenes o videos compatibles: máximo 20 MB por archivo y 30 MB en total. No se agregaron los archivos nuevos.';
      return;
    }
    selectedFiles = files;
    status.textContent = '';
    renderFiles();
  });

  if (local && !trialRequest) {
    fetch('/api/contact-capabilities').then(response => response.ok ? response.json() : null).then(result => {
      if (result?.localContactUploads !== true) return;
      uploadsReady = true;
      fileInput.disabled = false;
      form.querySelector('[data-local-note]').hidden = false;
      form.querySelector('[data-files-availability]').hidden = true;
    }).catch(() => { /* Existing text submissions remain available. */ });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity() || button.disabled) return;

    const data = new FormData(form);
    const payload = {
      name: data.get('Nombre'),
      email: data.get('Correo'),
      phone: data.get('Telefono'),
      project: data.get('Proyecto'),
      idealDate: data.get('Fecha'),
      message: data.get('Mensaje'),
      website: data.get('website')
    };

    button.disabled = true;
    button.textContent = 'Enviando…';
    status.className = 'form-status';
    status.textContent = 'Guardando tu solicitud de forma segura…';

    try {
      const multipart = new FormData();
      multipart.append('payload', JSON.stringify(payload));
      selectedFiles.forEach(file => multipart.append('attachments', file, file.name));
      const endpoint = trialRequest && local ? '/api/trial' : uploadsReady ? '/api/contact' : 'https://api.rotfstudio.com/submit';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: uploadsReady ? {} : { 'Content-Type': 'application/json' },
        body: uploadsReady ? multipart : JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || (trialRequest && result.ok !== true)) throw new Error(result.error || 'No pudimos enviar tu solicitud.');
      form.reset();
      if (trialRequest) {
        projectSelect.value = projectOptions['dia-del-novio'];
        form.querySelector('[name="Mensaje"]').value = 'Quiero mi prueba gratis de Día del Novio. Página de referencia: https://dia-del-novio.rotfstudio.com/bienvenida/dist/';
      }
      selectedFiles = [];
      renderFiles();
      status.className = 'form-status success';
      status.textContent = uploadsReady ? 'Solicitud y archivos guardados en este equipo. Esta prueba local no envía mensajes.' : '¡Listo! Recibimos tu idea y te contactaremos pronto.';
    } catch (error) {
      status.className = 'form-status error';
      status.textContent = error.message || 'Ocurrió un error. Intenta nuevamente.';
    } finally {
      button.disabled = false;
      button.innerHTML = originalLabel;
    }
  });
})();
