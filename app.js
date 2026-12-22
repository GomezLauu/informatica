// Utilidad para escapar texto antes de insertarlo en HTML
function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getPreferredUrl(item) {
    const params = new URLSearchParams(window.location.search);
    const isLocalMode = params.get('modo') === 'local' || window.PORTAL_MODE === 'local';
    if (isLocalMode && item.localUrl) return item.localUrl;
    if (item.url && !item.url.startsWith('PEGAR_LINK')) return item.url;
    if (item.localUrl) return item.localUrl;
    return item.url || 'PEGAR_LINK_DRIVE';
}

function getIconSvg(name) {
    const icons = {
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
        doc: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
        code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
        folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>'
    };
    const path = icons[name] || icons.doc;
    return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

const CHEVRON_SVG = '<svg class="accordion-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';

function getCourseHref(course) {
    if (course.file) return course.file;
    return `curso.html?id=${encodeURIComponent(course.id)}`;
}

function renderNavbarFromData(data, activeCourseId) {
    const nav = document.querySelector('.nav-links');
    if (!nav || !Array.isArray(data.courses)) return;

    const homeActive = !activeCourseId && Boolean(document.querySelector('.course-directory'));
    const links = [
        `<a href="index.html" class="nav-link${homeActive ? ' active' : ''}">Inicio</a>`,
        ...data.courses.map((c) => {
            const href = getCourseHref(c);
            const isActive = activeCourseId === c.id;
            return `<a href="${escapeHtml(href)}" class="nav-link${isActive ? ' active' : ''}">${escapeHtml(c.navLabel || c.yearBadge || c.id)}</a>`;
        })
    ];
    nav.innerHTML = links.join('');
}

// Renderizado dinámico desde datos.json (solo cuando corre por HTTP/HTTPS: GitHub Pages o servidor/.exe local)
function renderIndexFromData(data) {
    const site = data.site;
    const courses = data.courses;
    if (!site || !Array.isArray(courses)) return;

    renderNavbarFromData(data, null);
    document.title = `${site.departmentShort} | ${site.institution}`;

    const heroTitle = document.querySelector('.hero-copy h1');
    const heroIntro = document.querySelector('.hero-copy p');
    if (heroTitle) heroTitle.textContent = site.heroTitle;
    if (heroIntro) heroIntro.textContent = site.heroIntro;

    const aboutBlock = document.querySelector('.info-columns .info-block:not(.is-rules)');
    if (aboutBlock) {
        const paragraphs = (site.aboutParagraphs || [])
            .map((p) => `<p>${escapeHtml(p)}</p>`)
            .join('');
        aboutBlock.innerHTML = `<h3>${escapeHtml(site.aboutTitle)}</h3>${paragraphs}`;
    }

    const rulesBlock = document.querySelector('.info-columns .info-block.is-rules');
    if (rulesBlock) {
        const rules = (site.rules || [])
            .map((r) => `<li><strong>${escapeHtml(r.label)}</strong> ${escapeHtml(r.text)}</li>`)
            .join('');
        rulesBlock.innerHTML = `<h3>${escapeHtml(site.rulesTitle)}</h3><ul class="guideline-list">${rules}</ul>`;
    }

    const directory = document.querySelector('.course-directory');
    if (directory) {
        directory.innerHTML = courses
            .map((c) => `
                <li>
                    <a href="${escapeHtml(getCourseHref(c))}" class="course-row">
                        <div class="course-row-main">
                            <div class="course-row-head">
                                <span class="year-badge">${escapeHtml(c.yearBadge)}</span>
                                <h3>${escapeHtml(c.title)}</h3>
                            </div>
                            <p>${escapeHtml(c.shortDesc)}</p>
                        </div>
                        <span class="row-cta">Entrar al curso →</span>
                    </a>
                </li>`)
            .join('');
    }

    const docList = document.querySelector('.doc-list');
    if (docList) {
        docList.innerHTML = (site.generalLinks || [])
            .map((link) => {
                const href = getPreferredUrl(link);
                return `
                    <li>
                        <a href="${escapeHtml(href)}" target="_blank" rel="noopener">
                            <span class="doc-title-wrap">
                                ${getIconSvg(link.icon)}
                                <span>${escapeHtml(link.title)}</span>
                            </span>
                            <span class="badge ${escapeHtml(link.badgeClass || 'b-recurso')}">${escapeHtml(link.badge)}</span>
                        </a>
                    </li>`;
            })
            .join('');
    }

    const footerSpans = document.querySelectorAll('footer .footer-inner span');
    if (footerSpans[0] && site.footerLeft) footerSpans[0].textContent = site.footerLeft;
    if (footerSpans[1] && site.footerRight) footerSpans[1].textContent = site.footerRight;
}

function renderCourseFromData(data, courseId) {
    const course = (data.courses || []).find((c) => c.id === courseId);
    const site = data.site;
    renderNavbarFromData(data, courseId);

    if (!course) {
        const header = document.querySelector('.course-header');
        if (header) {
            header.innerHTML = '<h1>Curso no encontrado</h1><p>Revisá el menú principal o agregá este año desde el Acceso docente.</p>';
        }
        return;
    }

    document.title = `${course.navLabel} — ${course.title} | ${site?.institution || ''}`;

    const breadcrumbCourse = document.getElementById('breadcrumb-course');
    if (breadcrumbCourse) {
        breadcrumbCourse.textContent = course.navLabel || course.yearBadge || course.id;
    }

    // Header del curso
    const header = document.querySelector('.course-header');
    if (header) {
        header.innerHTML = `
            <span class="year-badge">${escapeHtml(course.yearBadge)}</span>
            <h1>${escapeHtml(course.title)}</h1>
            <p>${escapeHtml(course.headerDesc)}</p>`;
    }

    // Qué vamos a aprender
    const overview = document.getElementById('propositos');
    if (overview) {
        const pills = (course.pills || [])
            .map((p) => `<span class="content-pill">${escapeHtml(p)}</span>`)
            .join('');
        overview.innerHTML = `
            <h2>${escapeHtml(course.overviewTitle)}</h2>
            <p>${escapeHtml(course.overviewText)}</p>
            <div class="content-pills">${pills}</div>`;
    }

    // Banner cronograma
    const banner = document.querySelector('.schedule-banner');
    if (banner) {
        const scheduleUrl = course.scheduleUrl || site?.scheduleUrl || 'PEGAR_LINK_DRIVE';
        banner.innerHTML = `
            <div class="schedule-banner-main">
                ${getIconSvg('calendar')}
                <div class="schedule-banner-text">
                    <strong>${escapeHtml(course.scheduleTitle)}</strong>
                    <span>${escapeHtml(course.scheduleDesc)}</span>
                </div>
            </div>
            <a href="${escapeHtml(scheduleUrl)}" target="_blank" rel="noopener" class="btn-primary">${escapeHtml(course.scheduleButton || 'Abrir Cronograma ↗')}</a>`;
    }

    // Sidebar
    const sidebarInner = document.querySelector('#course-sidebar .sidebar-inner');
    if (sidebarInner) {
        const unitLinks = (course.units || [])
            .map((u, idx) => `<li><a href="#unidad-${idx + 1}">${escapeHtml(u.sidebarLabel || `${u.code}. ${u.title}`)}</a></li>`)
            .join('');

        const driveLinks = [];
        (course.resourceGroups || []).forEach((g) => {
            (g.items || []).forEach((item) => {
                const href = getPreferredUrl(item);
                driveLinks.push(`<li><a href="${escapeHtml(href)}" target="_blank" rel="noopener"><span>${escapeHtml(item.sidebarLabel || item.title)}</span><span>↗</span></a></li>`);
            });
        });
        const scheduleUrl = course.scheduleUrl || site?.scheduleUrl || 'PEGAR_LINK_DRIVE';
        driveLinks.push(`<li><a href="${escapeHtml(scheduleUrl)}" target="_blank" rel="noopener"><span>Cronograma General</span><span>↗</span></a></li>`);
        driveLinks.push('<li><a href="index.html"><span>← Volver al Inicio</span></a></li>');

        sidebarInner.innerHTML = `
            <div class="sidebar-group">
                <div class="sidebar-title">Contenido del curso</div>
                <ul class="sidebar-nav">
                    <li><a href="#propositos">${escapeHtml(course.overviewTitle === '¿Qué vamos a aprender?' ? 'Qué vamos a aprender' : 'Qué se busca enseñar')}</a></li>
                    <li><a href="#recursos">Material y Guías</a></li>
                    ${unitLinks}
                </ul>
            </div>
            <div class="sidebar-group">
                <div class="sidebar-title">Accesos en Drive</div>
                <ul class="sidebar-nav">
                    ${driveLinks.join('')}
                </ul>
            </div>`;
    }

    // Bloque de recursos / guías
    const resourcesSection = document.getElementById('recursos');
    if (resourcesSection) {
        const groupsHtml = (course.resourceGroups || [])
            .map((g, gIdx) => {
                const items = g.items || [];
                const panelId = `panel-rec-${course.id}-${gIdx}`;
                const rows = items
                    .map((item) => {
                        const href = getPreferredUrl(item);
                        return `
                            <li class="resource-row">
                                <div class="resource-info">
                                    <div class="resource-head">
                                        <span class="resource-type">${escapeHtml(item.type)}</span>
                                        <span class="resource-title">${escapeHtml(item.title)}</span>
                                    </div>
                                    <p class="resource-desc">${escapeHtml(item.desc)}</p>
                                </div>
                                <a href="${escapeHtml(href)}" target="_blank" rel="noopener" class="resource-link">${escapeHtml(item.urlLabel || 'Abrir ↗')}</a>
                            </li>`;
                    })
                    .join('');

                return `
                    <div class="accordion ${g.open ? 'is-open' : ''}">
                        <button type="button" class="accordion-trigger" aria-expanded="${g.open ? 'true' : 'false'}" aria-controls="${panelId}">
                            <span class="accordion-title-wrap">
                                <span class="accordion-code">${escapeHtml(g.code)}</span>
                                <span class="accordion-title">${escapeHtml(g.title)}</span>
                            </span>
                            <span class="accordion-right">
                                <span class="accordion-meta">${items.length} ${items.length === 1 ? 'recurso' : 'recursos'}</span>
                                ${CHEVRON_SVG}
                            </span>
                        </button>
                        <div id="${panelId}" class="accordion-panel">
                            <div class="accordion-panel-inner">
                                <div class="accordion-body">
                                    <ul class="resource-list">${rows}</ul>
                                </div>
                            </div>
                        </div>
                    </div>`;
            })
            .join('');

        resourcesSection.innerHTML = `
            <div class="course-section-head">
                <h2>${escapeHtml(course.resourcesHeading || 'Trabajos Prácticos y Material en Drive')}</h2>
            </div>
            ${groupsHtml}`;
    }

    // Buscador placeholder
    const searchInput = document.getElementById('course-search');
    if (searchInput && course.searchPlaceholder) {
        searchInput.placeholder = course.searchPlaceholder;
    }

    // Unidades y temas
    const main = document.querySelector('main.content');
    if (main) {
        main.querySelectorAll('section.accordion.unit').forEach((el) => el.remove());

        const unitsHtml = (course.units || [])
            .map((u, idx) => {
                const topics = u.topics || [];
                const panelId = `panel-u${idx + 1}`;
                const topicsHtml = topics
                    .map((t) => `
                        <li class="topic-item">
                            <div class="topic-info">
                                <div class="topic-title"><span class="topic-code">${escapeHtml(t.code)}</span>${escapeHtml(t.title)}</div>
                                <p class="topic-summary">${escapeHtml(t.summary)}</p>
                            </div>
                            <span class="topic-tag">${escapeHtml(t.tag)}</span>
                        </li>`)
                    .join('');

                return `
                    <section id="unidad-${idx + 1}" class="accordion unit ${u.open ? 'is-open' : ''}">
                        <button type="button" class="accordion-trigger" aria-expanded="${u.open ? 'true' : 'false'}" aria-controls="${panelId}">
                            <span class="accordion-title-wrap">
                                <span class="accordion-code">${escapeHtml(u.code)}</span>
                                <span class="accordion-title">${escapeHtml(u.title)}</span>
                            </span>
                            <span class="accordion-right">
                                <span class="accordion-meta">${topics.length} ${topics.length === 1 ? 'tema' : 'temas'}</span>
                                ${CHEVRON_SVG}
                            </span>
                        </button>
                        <div id="${panelId}" class="accordion-panel">
                            <div class="accordion-panel-inner">
                                <div class="accordion-body">
                                    <p class="unit-desc">${escapeHtml(u.desc)}</p>
                                    <ul class="topic-list">${topicsHtml}</ul>
                                </div>
                            </div>
                        </div>
                    </section>`;
            })
            .join('');

        main.insertAdjacentHTML('beforeend', unitsHtml);
    }

    const footerSpans = document.querySelectorAll('footer .footer-inner span');
    if (footerSpans[0] && course.footerLabel) footerSpans[0].textContent = course.footerLabel;
    if (footerSpans[1] && site?.department && site?.institution) {
        footerSpans[1].textContent = `${site.department} · ${site.institution}`;
    }
}

function detectCourseId() {
    const bodyCourse = document.body?.dataset?.course;
    if (bodyCourse) return bodyCourse;
    const params = new URLSearchParams(window.location.search);
    const paramId = params.get('id');
    if (paramId) return paramId;
    const file = (window.location.pathname.split('/').pop() || '').toLowerCase();
    const match = file.match(/^(1ro|2do|3ro|5to)\.html$/);
    return match ? match[1] : null;
}

// 1. Altura dinámica del encabezado fijo + ocultar al bajar y mostrar al subir
function initAutoHideNavbar() {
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
}

// 2. Menú lateral plegable (escritorio y celular)
function initCollapsibleSidebar() {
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
}

// 3. Acordeones accesibles para unidades y trabajos prácticos / guías
function initAccordions() {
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
        if (!trigger || trigger.dataset.bound === '1') return;
        trigger.dataset.bound = '1';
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
        expandAllBtn.onclick = () => {
            document.querySelectorAll('.accordion').forEach((acc) => setAccordionOpen(acc, true));
        };
    }

    if (collapseAllBtn) {
        collapseAllBtn.onclick = () => {
            document.querySelectorAll('.accordion').forEach((acc) => setAccordionOpen(acc, false));
        };
    }

    function openTargetAccordion(hash) {
        if (!hash) return;
        const target = document.querySelector(hash);
        if (!target) return;
        const acc = target.closest('.accordion') || (target.classList.contains('accordion') ? target : null);
        if (acc) setAccordionOpen(acc, true);
    }

    if (!window.__accordionsHashBound) {
        window.__accordionsHashBound = true;
        window.addEventListener('hashchange', () => openTargetAccordion(window.location.hash));
        document.addEventListener('click', (event) => {
            const link = event.target.closest('a[href^="#"]');
            if (link) openTargetAccordion(link.getAttribute('href'));
        });
    }
    if (window.location.hash) openTargetAccordion(window.location.hash);
}

// 4. Buscador en páginas de curso (abre automáticamente los acordeones con coincidencias)
function initCourseSearch() {
    const searchInput = document.getElementById('course-search');
    if (!searchInput) return;

    const emptyState = document.getElementById('empty-search');

    function normalize(text) {
        return (text || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
    }

    function filterUnits() {
        const units = Array.from(document.querySelectorAll('.unit'));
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

    searchInput.oninput = filterUnits;

    if (!window.__searchKeysBound) {
        window.__searchKeysBound = true;
        document.addEventListener('keydown', (event) => {
            if (event.key === '/' && document.activeElement !== searchInput) {
                const tag = (document.activeElement?.tagName || '').toLowerCase();
                if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
                    event.preventDefault();
                    searchInput.focus();
                }
            } else if (event.key === 'Escape' && document.activeElement === searchInput) {
                searchInput.value = '';
                filterUnits();
                searchInput.blur();
            }
        });
    }
}

// 5. Botón "Volver arriba" que aparece recién después de scrollear
function initBackToTop() {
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
}

// 6. Indicador de sección activa en la barra lateral
function initSidebarSpy() {
    if (window.__sidebarSpyObserver) {
        window.__sidebarSpyObserver.disconnect();
    }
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
    window.__sidebarSpyObserver = observer;
}

// 7. Aviso si un enlace todavía tiene el placeholder PEGAR_LINK_DRIVE
document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (href.startsWith('PEGAR_LINK')) {
        event.preventDefault();
        alert('Enlace pendiente de carga: podés cargarlo desde admin.html o en datos.json.');
    }
});

// 8. Enlace discreto "Acceso docente" en el pie de página
function initAdminFooterLink() {
    const footerInner = document.querySelector('footer .footer-inner');
    if (!footerInner || footerInner.querySelector('.footer-admin-link')) return;

    const courseId = detectCourseId();
    const href = courseId ? `admin.html?curso=${encodeURIComponent(courseId)}` : 'admin.html';

    const link = document.createElement('a');
    link.href = href;
    link.className = 'footer-admin-link';
    link.title = 'Editar contenido del portal';
    link.textContent = 'Acceso docente';
    footerInner.appendChild(link);
}

// Inicialización principal: primero intenta cargar datos.json si estamos en HTTP/HTTPS
(async function bootstrapPortal() {
    initAutoHideNavbar();
    initCollapsibleSidebar();
    initBackToTop();

    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        try {
            const res = await fetch('datos.json', { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                const courseId = detectCourseId();
                if (courseId) {
                    renderCourseFromData(data, courseId);
                } else if (document.querySelector('.course-directory')) {
                    renderIndexFromData(data);
                } else {
                    renderNavbarFromData(data, null);
                }
            }
        } catch (err) {
            console.warn('No se pudo cargar datos.json; se usa el HTML estático.', err);
        }
    }

    initAccordions();
    initCourseSearch();
    initSidebarSpy();
    initAdminFooterLink();
})();
