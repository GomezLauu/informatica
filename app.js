// Tema claro / oscuro persistente
(function initTheme() {
    if (localStorage.getItem('theme') === 'dark') {
        document.body.dataset.theme = 'dark';
    }
})();

function toggleTheme() {
    const isDark = document.body.dataset.theme === 'dark';
    document.body.dataset.theme = isDark ? '' : 'dark';
    localStorage.setItem('theme', isDark ? 'light' : 'dark');
}

// Buscador en páginas de curso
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

    searchInput.addEventListener('input', () => {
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
    });
})();

// Aviso amigable si un enlace todavía tiene el placeholder PEGAR_LINK_DRIVE
document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('PEGAR_LINK')) {
        event.preventDefault();
        alert('Enlace pendiente de carga: reemplazá "' + href + '" por la URL real de Google Drive en el archivo HTML.');
    }
});
