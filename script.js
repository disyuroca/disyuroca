document.addEventListener('DOMContentLoaded', function() {
    /* ==========================================
       1. MENÚ MÓVIL
       ========================================== */
    const navToggle = document.getElementById('navToggle');
    const mobileMenu = document.getElementById('mobileMenu');

    if (navToggle && mobileMenu) {
        function closeMobileMenu(returnFocus) {
            if (!mobileMenu.classList.contains('open')) return;
            mobileMenu.classList.remove('open');
            navToggle.setAttribute('aria-expanded', 'false');
            if (returnFocus) navToggle.focus();
        }

        navToggle.addEventListener('click', function() {
            const isOpen = mobileMenu.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
        });

        mobileMenu.querySelectorAll('a').forEach(function(link) {
            link.addEventListener('click', function() {
                closeMobileMenu(false);
            });
        });

        document.addEventListener('keydown', function(event) {
            if (event.key === 'Escape') {
                closeMobileMenu(true);
            }
        });

        document.addEventListener('click', function(event) {
            if (!mobileMenu.classList.contains('open')) return;
            if (!mobileMenu.contains(event.target) && !navToggle.contains(event.target)) {
                closeMobileMenu(false);
            }
        });

        if (window.matchMedia) {
            const desktopMq = window.matchMedia('(min-width: 901px)');
            const handleResize = function(e) {
                if (e.matches) closeMobileMenu(false);
            };
            if (typeof desktopMq.addEventListener === 'function') {
                desktopMq.addEventListener('change', handleResize);
            }
        }
    }

    /* ==========================================
       2. BUSCADOR Y FILTROS DEL CATÁLOGO
       ========================================== */
    const searchInput = document.getElementById('catalogSearch');
    const filterContainer = document.getElementById('categoryFilters');
    const catalogGrid = document.getElementById('catalogGrid');
    const catalogCount = document.getElementById('catalogCount');
    const noResultsBox = document.getElementById('noResultsBox');

    if (catalogGrid && (searchInput || filterContainer)) {
        const cards = Array.from(catalogGrid.querySelectorAll('.product-card'));
        let activeCategory = 'all';

        function normalizeText(str) {
            return (str || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
        }

        function applyCatalogFilter() {
            const query = normalizeText(searchInput ? searchInput.value.trim() : '');
            let visibleCards = 0;
            let visibleProducts = 0;

            cards.forEach(function(card) {
                const cardCategory = card.getAttribute('data-category');
                const categoryMatches = activeCategory === 'all' || cardCategory === activeCategory;
                const titleText = normalizeText(card.querySelector('h3')?.textContent);
                const accordion = card.querySelector('.product-accordion');
                const items = Array.from(card.querySelectorAll('.catalog-item'));

                if (!categoryMatches) {
                    card.classList.add('hidden-card');
                    return;
                }

                if (!query) {
                    card.classList.remove('hidden-card');
                    if (card.classList.contains('scroll-reveal') && !card.classList.contains('is-visible')) {
                        card.classList.add('is-visible', 'reveal-done');
                        card.removeAttribute('data-reveal-delay');
                    }
                    if (accordion && accordion.dataset.openedBySearch === 'true') {
                        accordion.open = false;
                        delete accordion.dataset.openedBySearch;
                    }
                    items.forEach(function(item) { item.classList.remove('hidden-item'); });
                    visibleCards++;
                    visibleProducts += items.length;
                    return;
                }

                const titleMatches = titleText.includes(query);
                let matchedItemsCount = 0;

                items.forEach(function(item) {
                    const itemMatches = titleMatches || normalizeText(item.textContent).includes(query);
                    item.classList.toggle('hidden-item', !itemMatches);
                    if (itemMatches) matchedItemsCount++;
                });

                if (matchedItemsCount > 0) {
                    card.classList.remove('hidden-card');
                    if (card.classList.contains('scroll-reveal') && !card.classList.contains('is-visible')) {
                        card.classList.add('is-visible', 'reveal-done');
                        card.removeAttribute('data-reveal-delay');
                    }
                    if (accordion && !accordion.open) {
                        accordion.open = true;
                        accordion.dataset.openedBySearch = 'true';
                    }
                    visibleCards++;
                    visibleProducts += matchedItemsCount;
                } else {
                    card.classList.add('hidden-card');
                }
            });

            if (catalogCount) {
                const lineWord = visibleCards === 1 ? 'línea' : 'líneas';
                const prodWord = visibleProducts === 1 ? 'producto' : 'productos';
                catalogCount.textContent = `Mostrando ${visibleCards} ${lineWord} · ${visibleProducts} ${prodWord}`;
            }

            if (noResultsBox) {
                noResultsBox.classList.toggle('visible', visibleCards === 0);
            }
        }

        if (searchInput) {
            searchInput.addEventListener('input', applyCatalogFilter);
        }

        if (filterContainer) {
            const filterButtons = Array.from(filterContainer.querySelectorAll('.filter-pill'));

            filterButtons.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    filterButtons.forEach(function(b) {
                        b.classList.remove('active');
                    });
                    btn.classList.add('active');
                    activeCategory = btn.getAttribute('data-filter') || 'all';
                    applyCatalogFilter();
                });
            });

            // Leer parámetro ?categoria=... desde enlaces externos o Home
            const params = new URLSearchParams(window.location.search);
            const initialCategory = params.get('categoria');
            if (initialCategory) {
                const targetBtn = filterButtons.find(function(b) {
                    return b.getAttribute('data-filter') === initialCategory;
                });
                if (targetBtn) {
                    filterButtons.forEach(function(b) { b.classList.remove('active'); });
                    targetBtn.classList.add('active');
                    activeCategory = initialCategory;
                    applyCatalogFilter();
                }
            }
        }
    }

    /* ==========================================
       3. FORMULARIO DE CONTACTO (FORMSUBMIT AJAX)
       ========================================== */
    const contactForm = document.getElementById('contactForm');

    if (contactForm) {
        // Puedes reemplazar el correo por el token aleatorio de FormSubmit recibido al activar el formulario
        const FORMSUBMIT_ENDPOINT = "https://formsubmit.co/ajax/administracion@disyuroca.com";
        const COOLDOWN_MS = 15000;
        let lastSubmitTime = 0;

        contactForm.addEventListener('submit', function(event) {
            event.preventDefault();

            const form = event.target;
            const submitBtn = document.getElementById('submitBtn');
            const formStatus = document.getElementById('formStatus');
            const originalLabel = submitBtn.textContent;

            const formData = new FormData(form);
            const formObject = Object.fromEntries(formData);

            // Honeypot anti-bots: si viene relleno, abortar silenciosamente
            if (formObject._honey && String(formObject._honey).trim() !== '') {
                form.reset();
                return;
            }

            // Enfriamiento básico contra envíos repetidos
            const now = Date.now();
            if (now - lastSubmitTime < COOLDOWN_MS) {
                if (formStatus) {
                    formStatus.className = 'form-status error';
                    formStatus.textContent = "Por favor espera unos segundos antes de enviar otra solicitud.";
                }
                return;
            }

            // Validar que los campos obligatorios no sean solo espacios
            const nameVal = String(formObject.Nombre_o_Empresa || '').trim();
            const emailVal = String(formObject.Correo_Electronico || '').trim();
            const msgVal = String(formObject.Mensaje || '').trim();

            if (!nameVal || !emailVal || !msgVal) {
                if (formStatus) {
                    formStatus.className = 'form-status error';
                    formStatus.textContent = "Por favor completa tu nombre, correo electrónico y mensaje sin dejar campos vacíos.";
                }
                return;
            }

            formObject.Nombre_o_Empresa = nameVal;
            formObject.Correo_Electronico = emailVal;
            formObject.Mensaje = msgVal;
            if (formObject.Telefono) {
                formObject.Telefono = String(formObject.Telefono).trim();
            }

            submitBtn.textContent = "Enviando solicitud...";
            submitBtn.disabled = true;

            if (formStatus) {
                formStatus.className = 'form-status';
                formStatus.textContent = '';
            }

            fetch(FORMSUBMIT_ENDPOINT, {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                },
                body: JSON.stringify(formObject)
            })
            .then(function(response) {
                if (!response.ok) throw new Error('Error de red');
                return response.json();
            })
            .then(function(data) {
                if (!data || (data.success !== true && data.success !== 'true')) {
                    throw new Error((data && data.message) || 'Envío rechazado por el servidor');
                }
                lastSubmitTime = Date.now();
                if (formStatus) {
                    formStatus.className = 'form-status success';
                    formStatus.textContent = "¡Solicitud enviada correctamente! Nos pondremos en contacto contigo a la brevedad.";
                }
                form.reset();
            })
            .catch(function(error) {
                if (formStatus) {
                    formStatus.className = 'form-status error';
                    formStatus.textContent = "Hubo un problema al enviar tu mensaje. Por favor, inténtalo de nuevo o escríbenos por WhatsApp.";
                }
                console.error("Error al enviar:", error);
            })
            .finally(function() {
                submitBtn.textContent = originalLabel;
                submitBtn.disabled = false;
            });
        });
    }

    /* ==========================================
       4. ANIMACIONES DE ENTRADA AL HACER SCROLL
       ========================================== */
    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion && 'IntersectionObserver' in window) {
        const revealTargets = [];
        const DELAY_BUCKETS = [0, 60, 70, 75, 80, 90, 100, 140, 150, 160, 180, 210, 240];

        function bucketDelay(ms) {
            if (ms <= 0) return 0;
            let closest = DELAY_BUCKETS[1];
            let minDiff = Math.abs(ms - closest);
            for (let i = 2; i < DELAY_BUCKETS.length; i++) {
                const diff = Math.abs(ms - DELAY_BUCKETS[i]);
                if (diff < minDiff) {
                    minDiff = diff;
                    closest = DELAY_BUCKETS[i];
                }
            }
            return closest;
        }

        function registerReveal(elements, options) {
            const opts = options || {};
            const type = opts.type || 'up';
            const baseDelay = opts.baseDelay || 0;
            const stagger = opts.stagger || 0;
            const rowSize = opts.rowSize || 0;
            const alternate = Boolean(opts.alternate);

            Array.from(elements).forEach(function(el, index) {
                if (!el || el.classList.contains('scroll-reveal')) return;

                const revealType = alternate ? (index % 2 === 0 ? 'left' : 'right') : type;
                const slot = rowSize > 0 ? (index % rowSize) : index;
                const delayMs = bucketDelay(baseDelay + (slot * stagger));

                el.classList.add('scroll-reveal');
                if (revealType !== 'up') {
                    el.setAttribute('data-reveal', revealType);
                }
                if (delayMs > 0) {
                    el.setAttribute('data-reveal-delay', String(delayMs));
                }
                el.dataset.revealDelayMs = String(delayMs);
                revealTargets.push(el);
            });
        }

        // Bloques principales y cabeceras
        registerReveal(document.querySelectorAll('.hero-content'), { type: 'left', baseDelay: 0 });
        registerReveal(document.querySelectorAll('.hero-media'), { type: 'right', baseDelay: 100 });
        registerReveal(document.querySelectorAll('.about-hero-text'), { type: 'left', baseDelay: 0 });
        registerReveal(document.querySelectorAll('.about-brand-card'), { type: 'right', baseDelay: 100 });
        registerReveal(document.querySelectorAll('.contact-info-block > div:not(.contact-cards-list)'), { type: 'left', baseDelay: 0, stagger: 80 });
        registerReveal(document.querySelectorAll('.contact-form'), { type: 'right', baseDelay: 100 });

        registerReveal(document.querySelectorAll('.section-header'), { type: 'up' });
        registerReveal(document.querySelectorAll('.banner-info'), { type: 'up', baseDelay: 60 });
        registerReveal(document.querySelectorAll('.catalog-controls'), { type: 'up', baseDelay: 100 });
        registerReveal(document.querySelectorAll('.stats-bar'), { type: 'zoom' });
        registerReveal(document.querySelectorAll('.cta-banner'), { type: 'zoom' });
        registerReveal(document.querySelectorAll('.packaging-section > .section-eyebrow, .packaging-title, .packaging-subtitle-text'), { type: 'up', stagger: 70 });

        // Tarjetas y listas con efecto escalonado
        registerReveal(document.querySelectorAll('.features .feature-card'), { type: 'up', stagger: 80 });
        registerReveal(document.querySelectorAll('.lines-preview-grid .line-preview-card'), { type: 'up', stagger: 80 });
        registerReveal(document.querySelectorAll('.section-cta-center'), { type: 'up', baseDelay: 80 });
        registerReveal(document.querySelectorAll('.sectors-grid .sector-card'), { alternate: true, stagger: 90, rowSize: 2 });
        registerReveal(document.querySelectorAll('#catalogGrid .product-card'), { type: 'up', stagger: 75, rowSize: 3 });
        registerReveal(document.querySelectorAll('.packaging-grid .packaging-card'), { type: 'zoom', stagger: 90 });
        registerReveal(document.querySelectorAll('.mission-vision-grid .mv-card'), { alternate: true, stagger: 90, rowSize: 2 });
        registerReveal(document.querySelectorAll('.values-grid .value-card'), { type: 'up', stagger: 70, rowSize: 4 });
        registerReveal(document.querySelectorAll('.process-grid .process-step'), { type: 'up', stagger: 90 });
        registerReveal(document.querySelectorAll('.contact-cards-list .contact-item-card'), { type: 'up', baseDelay: 80, stagger: 75 });
        registerReveal(document.querySelectorAll('.site-footer .footer-col'), { type: 'up', stagger: 80 });

        // Página de enlaces (links.html)
        registerReveal(document.querySelectorAll('.profile-card'), { type: 'zoom', baseDelay: 0 });
        registerReveal(document.querySelectorAll('.links-container > *'), { type: 'up', baseDelay: 60, stagger: 60 });
        registerReveal(document.querySelectorAll('.features-grid .feature-card'), { type: 'up', stagger: 70 });
        registerReveal(document.querySelectorAll('.linktree-footer'), { type: 'zoom', baseDelay: 60 });

        if (revealTargets.length > 0) {
            document.documentElement.classList.add('scroll-anim-ready');

            function finishReveal(el) {
                if (el.classList.contains('reveal-done')) return;
                el.classList.add('reveal-done');
                el.removeAttribute('data-reveal-delay');
            }

            function revealElement(el) {
                if (el.classList.contains('is-visible')) return;
                el.classList.add('is-visible');

                const delayMs = parseInt(el.dataset.revealDelayMs || '0', 10) || 0;
                const fallbackTimer = window.setTimeout(function() {
                    finishReveal(el);
                }, 900 + delayMs);

                el.addEventListener('transitionend', function onEnd(event) {
                    if (event.target !== el) return;
                    if (event.propertyName !== 'opacity' && event.propertyName !== 'transform') return;
                    window.clearTimeout(fallbackTimer);
                    el.removeEventListener('transitionend', onEnd);
                    finishReveal(el);
                });
            }

            const observer = new IntersectionObserver(function(entries, obs) {
                entries.forEach(function(entry) {
                    if (!entry.isIntersecting) return;
                    revealElement(entry.target);
                    obs.unobserve(entry.target);
                });
            }, {
                threshold: 0.02,
                rootMargin: '0px 0px -20px 0px'
            });

            // Esperar dos frames para que el navegador pinte el estado inicial antes de animar
            window.requestAnimationFrame(function() {
                window.requestAnimationFrame(function() {
                    revealTargets.forEach(function(el) {
                        observer.observe(el);
                    });
                });
            });
        }
    }
});
