// Identidad visual: Dark Mode (#0B1528) por defecto, con opción de modo claro
(function initTheme() {
    if (localStorage.getItem('theme') === 'light') {
        document.body.dataset.theme = 'light';
    }
    updateThemeButton();
})();

function updateThemeButton() {
    const label = document.querySelector('.theme-label');
    if (!label) return;
    const isLight = document.body.dataset.theme === 'light';
    label.textContent = isLight ? 'Oscuro' : 'Claro';
}

function toggleTheme() {
    const isLight = document.body.dataset.theme === 'light';
    document.body.dataset.theme = isLight ? '' : 'light';
    localStorage.setItem('theme', isLight ? 'dark' : 'light');
    updateThemeButton();
}

// Buscador en páginas de curso + atajo '/'
(function initCourseSearch() {
    const searchInput = document.getElementById('course-search');
    if (!searchInput) return;

    const units = Array.from(document.querySelectorAll('.unit'));
    const emptyState = document.getElementById('empty-search');

    function normalize(text) {
        return (text || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function filterUnits() {
        const query = normalize(searchInput.value.trim());
        let visibleUnits = 0;

        units.forEach((unit) => {
            const unitHeader = unit.querySelector('h2')?.textContent || '';
            const unitDesc = unit.querySelector('.unit-desc')?.textContent || '';
            const unitMatches = query !== '' && normalize(unitHeader + ' ' + unitDesc).includes(query);

            const items = Array.from(unit.querySelectorAll('.topic-item, .doc-list li'));
            if (items.length === 0) {
                const show = query === '' || unitMatches;
                unit.style.display = show ? '' : 'none';
                if (show) visibleUnits++;
                return;
            }

            let visibleItems = 0;
            items.forEach((item) => {
                const itemMatches = query === '' || unitMatches || normalize(item.textContent).includes(query);
                item.style.display = itemMatches ? '' : 'none';
                if (itemMatches) visibleItems++;
            });

            const showUnit = visibleItems > 0;
            unit.style.display = showUnit ? '' : 'none';
            if (showUnit) visibleUnits++;
        });

        if (emptyState) {
            emptyState.style.display = visibleUnits === 0 ? 'block' : 'none';
        }
    }

    searchInput.addEventListener('input', filterUnits);

    document.addEventListener('keydown', (event) => {
        if (event.key === '/' && document.activeElement !== searchInput) {
            const tag = (document.activeElement?.tagName || '').toLowerCase();
            if (tag !== 'input' && tag !== 'textarea') {
                event.preventDefault();
                searchInput.focus();
            }
        } else if (event.key === 'Escape' && document.activeElement === searchInput) {
            searchInput.value = '';
            filterUnits();
            searchInput.blur();
        }
    });
})();

// Indicador de sección activa en la barra lateral
(function initSidebarSpy() {
    const links = Array.from(document.querySelectorAll('.sidebar-nav a[href^="#"]'));
    if (links.length === 0 || !('IntersectionObserver' in window)) return;

    const sections = links
        .map((link) => document.querySelector(link.getAttribute('href')))
        .filter(Boolean);

    if (sections.length === 0) return;

    function setActive(id) {
        links.forEach((link) => {
            const match = link.getAttribute('href') === '#' + id;
            link.classList.toggle('is-current', match);
        });
    }

    setActive(sections[0].id);

    const observer = new IntersectionObserver(
        (entries) => {
            const visible = entries.find((entry) => entry.isIntersecting);
            if (visible) setActive(visible.target.id);
        },
        { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
})();

// Aviso si un enlace todavía tiene el placeholder PEGAR_LINK_DRIVE
document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('PEGAR_LINK')) {
        event.preventDefault();
        alert('Enlace pendiente de carga: reemplazá "' + href + '" por la URL real de Google Drive en el archivo HTML.');
    }
});
