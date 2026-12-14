// 1. Altura dinámica del encabezado fijo + ocultar al bajar y mostrar al subir
(function initAutoHideNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    function syncNavHeight() {
        document.documentElement.style.setProperty('--nav-height', navbar.offsetHeight + 'px');
    }

    syncNavHeight();
    window.addEventListener('resize', syncNavHeight, { passive: true });

    let lastY = Math.max(0, window.scrollY);
    let ticking = false;

    function setHidden(hidden) {
        navbar.classList.toggle('is-hidden', hidden);
        document.body.classList.toggle('nav-is-hidden', hidden);
    }

    navbar.addEventListener('focusin', () => setHidden(false));

    window.addEventListener(
        'scroll',
        () => {
            if (ticking) return;
            window.requestAnimationFrame(() => {
                const currentY = Math.max(0, window.scrollY);
                if (currentY <= 72) {
                    setHidden(false);
                } else if (currentY > lastY + 5) {
                    setHidden(true);
                } else if (currentY < lastY - 5) {
                    setHidden(false);
                }
                lastY = currentY;
                ticking = false;
            });
            ticking = true;
        },
        { passive: true }
    );
})();

// 2. Menú lateral plegable (escritorio y celular)
(function initCollapsibleSidebar() {
    const layout = document.getElementById('course-layout');
    const toggleBtn = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('course-sidebar');
    if (!layout || !toggleBtn || !sidebar) return;

    const labelEl = toggleBtn.querySelector('.sidebar-toggle-label');

    function setSidebarState(collapsed) {
        layout.classList.toggle('is-sidebar-collapsed', collapsed);
        toggleBtn.setAttribute('aria-expanded', String(!collapsed));
        if (labelEl) {
            labelEl.textContent = collapsed ? 'Mostrar índice' : 'Ocultar índice';
        }
    }

    setSidebarState(window.innerWidth <= 860);

    toggleBtn.addEventListener('click', () => {
        const isCollapsed = layout.classList.contains('is-sidebar-collapsed');
        setSidebarState(!isCollapsed);
    });

    sidebar.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (link && window.innerWidth <= 860) {
            setSidebarState(true);
        }
    });
})();

// 3. Acordeones accesibles para unidades y trabajos prácticos / guías
(function initAccordions() {
    const accordions = Array.from(document.querySelectorAll('.accordion'));
    if (accordions.length === 0) return;

    function setAccordionOpen(acc, open) {
        const trigger = acc.querySelector('.accordion-trigger');
        acc.classList.toggle('is-open', open);
        if (trigger) {
            trigger.setAttribute('aria-expanded', String(open));
        }
    }

    accordions.forEach((acc) => {
        const trigger = acc.querySelector('.accordion-trigger');
        if (!trigger) return;
        const initialOpen = acc.classList.contains('is-open');
        trigger.setAttribute('aria-expanded', String(initialOpen));

        trigger.addEventListener('click', () => {
            const isOpen = acc.classList.contains('is-open');
            setAccordionOpen(acc, !isOpen);
        });
    });

    const expandAllBtn = document.getElementById('expand-all');
    const collapseAllBtn = document.getElementById('collapse-all');

    if (expandAllBtn) {
        expandAllBtn.addEventListener('click', () => {
            accordions.forEach((acc) => setAccordionOpen(acc, true));
        });
    }

    if (collapseAllBtn) {
        collapseAllBtn.addEventListener('click', () => {
            accordions.forEach((acc) => setAccordionOpen(acc, false));
        });
    }

    function openTargetAccordion(hash) {
        if (!hash) return;
        const target = document.querySelector(hash);
        if (!target) return;
        const acc = target.closest('.accordion') || (target.classList.contains('accordion') ? target : null);
        if (acc) setAccordionOpen(acc, true);
    }

    window.addEventListener('hashchange', () => openTargetAccordion(window.location.hash));
    if (window.location.hash) openTargetAccordion(window.location.hash);

    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[href^="#"]');
        if (link) openTargetAccordion(link.getAttribute('href'));
    });
})();

// 4. Buscador en páginas de curso (abre automáticamente los acordeones con coincidencias)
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
            const unitTitle = unit.querySelector('.accordion-title')?.textContent || '';
            const unitDesc = unit.querySelector('.unit-desc')?.textContent || '';
            const unitMatches = query !== '' && normalize(unitTitle + ' ' + unitDesc).includes(query);

            const items = Array.from(unit.querySelectorAll('.topic-item'));
            let visibleItems = 0;

            items.forEach((item) => {
                const itemMatches = query === '' || unitMatches || normalize(item.textContent).includes(query);
                item.style.display = itemMatches ? '' : 'none';
                if (itemMatches) visibleItems++;
            });

            const showUnit = items.length === 0 ? (query === '' || unitMatches) : visibleItems > 0;
            unit.style.display = showUnit ? '' : 'none';

            if (showUnit) {
                visibleUnits++;
                if (query !== '') {
                    unit.classList.add('is-open');
                    const trigger = unit.querySelector('.accordion-trigger');
                    if (trigger) trigger.setAttribute('aria-expanded', 'true');
                }
            }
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

// 5. Botón "Volver arriba" que aparece recién después de scrollear
(function initBackToTop() {
    const btn = document.getElementById('back-to-top');
    if (!btn) return;

    function updateVisibility() {
        btn.classList.toggle('is-visible', window.scrollY > 140);
    }

    window.addEventListener('scroll', updateVisibility, { passive: true });
    updateVisibility();

    btn.addEventListener('click', () => {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
})();

// 6. Indicador de sección activa en la barra lateral
(function initSidebarSpy() {
    const links = Array.from(document.querySelectorAll('.sidebar-nav a[href^="#"]'));
    if (links.length === 0 || !('IntersectionObserver' in window)) return;

    const sections = links
        .map((link) => document.querySelector(link.getAttribute('href')))
        .filter(Boolean);

    if (sections.length === 0) return;

    function setActive(id) {
        links.forEach((link) => {
            link.classList.toggle('is-current', link.getAttribute('href') === '#' + id);
        });
    }

    setActive(sections[0].id);

    const observer = new IntersectionObserver(
        (entries) => {
            const visible = entries.find((entry) => entry.isIntersecting);
            if (visible) setActive(visible.target.id);
        },
        { rootMargin: '-18% 0px -65% 0px', threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
})();

// 7. Aviso si un enlace todavía tiene el placeholder PEGAR_LINK_DRIVE
document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('PEGAR_LINK')) {
        event.preventDefault();
        alert('Enlace pendiente de carga: reemplazá "' + href + '" por la URL real de Google Drive en el archivo HTML.');
    }
});
