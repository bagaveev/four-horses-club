(function () {
    function q(sel, root = document) {
        return root.querySelector(sel);
    }

    function qa(sel, root = document) {
        return Array.from(root.querySelectorAll(sel));
    }

    function getSlidesPerView() {
        const w = window.innerWidth;
        if (w >= 1024) return 3;
        if (w >= 599) return 2;
        return 1;
    }

    function Slider(section) {
        this.section = section;
        this.viewport = q('.participants__slider', section);
        this.items = qa('.participants__slider__item', this.viewport);
        this.btnPrev = q('.participants__switcher .switcher__button_left', section);
        this.btnNext = q('.participants__switcher .switcher__button_right', section);
        this.currentEl = q('.participants__switcher__elements__current', section);
        this.totalEl = q('.participants__switcher__elements__total', section);

        this.slidesPerView = getSlidesPerView();
        this.activeIndex = 0;
        this.currentSlide = Math.min(this.items.length - 1, Math.max(0, this.slidesPerView - 1));
        this.interval = null;
        this._autoplayStarted = false;
        this.itemBasis = 0;

        this.setupTrack();
        this.layoutItems();
        this.ensureHeadClones();
        this.ensureTailClones();
        this.syncWindowToCurrentSlide();
        this.startVisual = (this._headCount || 0) + this.activeIndex;
        this.updateTotals();
        this.attach();
        this.bindTransitionNormalization();
        this.updateTransform();
        this.updateUI();
        this.observeVisibilityAndStart();
    }

    Slider.prototype.setupTrack = function () {
        if (!this.viewport) return;
        this.viewport.style.overflow = 'hidden';
        if (!this.viewport.classList.contains('js-has-track')) {
            const track = document.createElement('div');
            track.className = 'participants__track';
            const cs = getComputedStyle(this.viewport);
            track.style.display = 'flex';
            track.style.gap = cs.gap || '20px';
            track.style.willChange = 'transform';
            track.style.transition = 'transform 400ms ease';
            while (this.viewport.firstChild) {
                track.appendChild(this.viewport.firstChild);
            }
            this.viewport.appendChild(track);
            this.viewport.classList.add('js-has-track');
        }
        this.track = q('.participants__track', this.viewport);
    };

    Slider.prototype.getGap = function () {
        return parseFloat((getComputedStyle(this.track).gap || '20px')) || 0;
    };

    Slider.prototype.layoutItems = function () {
        if (!this.track) return;
        const gap = this.getGap();
        const vpWidth = this.viewport.getBoundingClientRect().width;
        const spv = this.slidesPerView;
        const basis = Math.max(0, (vpWidth - gap * (spv - 1)) / spv);
        this.itemBasis = basis;
        this.items.forEach((el) => {
            el.style.flex = `0 0 ${basis}px`;
            el.style.maxWidth = `${basis}px`;
        });
        this.cleanupClones();
        this._wrapCount = undefined;
    };

    Slider.prototype.ensureTailClones = function () {
        if (!this.track) return;
        const spv = this.slidesPerView;
        const existingTail = this.track.querySelectorAll('.participants__slider__item.is-clone.tail');
        for (let i = existingTail.length; i < spv; i++) {
            const orig = this.items[i];
            if (!orig) break;
            const clone = orig.cloneNode(true);
            clone.classList.add('is-clone', 'tail');
            const basis = this.itemBasis;
            clone.style.flex = `0 0 ${basis}px`;
            clone.style.maxWidth = `${basis}px`;
            this.track.appendChild(clone);
        }
        this._tailCount = spv;
    };

    Slider.prototype.ensureHeadClones = function () {
        if (!this.track) return;
        const spv = this.slidesPerView;
        const n = this.items.length;
        const existingHead = this.track.querySelectorAll('.participants__slider__item.is-clone.head');
        for (let i = existingHead.length; i < spv; i++) {
            const srcIndex = n - 1 - i;
            const orig = this.items[srcIndex];
            if (!orig) break;
            const clone = orig.cloneNode(true);
            clone.classList.add('is-clone', 'head');
            const basis = this.itemBasis;
            clone.style.flex = `0 0 ${basis}px`;
            clone.style.maxWidth = `${basis}px`;
            this.track.insertBefore(clone, this.track.firstChild);
        }
        this._headCount = spv;
    };

    Slider.prototype.maxStartIndex = function () {
        return Math.max(0, this.items.length - this.slidesPerView);
    };

    Slider.prototype.getStartIndex = function () {
        const n = this.items.length;
        const spv = this.slidesPerView;
        if (n === 0) return 0;
        const cs = (this.currentSlide || 0);
        let start = cs - (spv - 1);
        start = ((start % n) + n) % n;
        return start;
    };

    Slider.prototype.syncWindowToCurrentSlide = function () {
        this.activeIndex = this.getStartIndex();
    };

    Slider.prototype.cleanupClones = function () {
        if (!this.track) return;
        const clones = this.track.querySelectorAll('.participants__slider__item.is-clone');
        clones.forEach(cl => cl.remove());
    };

    Slider.prototype.applyClonesIfNeeded = function (start) {
        const n = this.items.length;
        const spv = this.slidesPerView;
        if (!this.track || n === 0) return 0;

        const existingClones = this.track.querySelectorAll('.participants__slider__item.is-clone');
        if (existingClones.length < spv) {
            for (let i = existingClones.length; i < spv; i++) {
                const orig = this.items[i];
                if (!orig) break;
                const clone = orig.cloneNode(true);
                clone.classList.add('is-clone');
                const basis = this.itemBasis;
                clone.style.flex = `0 0 ${basis}px`;
                clone.style.maxWidth = `${basis}px`;
                this.track.appendChild(clone);
            }
        }

        const tail = n - start;
        const wrapCount = Math.max(0, spv - tail);
        this._wrapCount = wrapCount;
        return wrapCount;
    };

    Slider.prototype.updateTotals = function () {
        if (this.totalEl) this.totalEl.textContent = String(this.items.length);
        const displayedCurrent = (this.currentSlide != null)
            ? (this.currentSlide + 1)
            : Math.min(this.items.length, this.activeIndex + this.slidesPerView);
        if (this.currentEl) this.currentEl.textContent = String(displayedCurrent);
    };

    Slider.prototype.updateUI = function () {
        const displayedCurrent = (this.currentSlide != null) ? (this.currentSlide + 1) : (Math.min(this.items.length, this.activeIndex + this.slidesPerView));
        if (this.currentEl) {
            this.currentEl.textContent = String(displayedCurrent);
        }
        if (this.btnPrev) this.btnPrev.classList.remove('disabled');
        if (this.btnNext) this.btnNext.classList.remove('disabled');
    };

    Slider.prototype.updateTransform = function () {
        if (!this.track) return;
        const gap = this.getGap();
        const step = (this.itemBasis + gap);
        let visual = (this.startVisual || 0);

        const maxVisual = this.getMaxVisualStart();
        const n = this.items.length;
        if (n > 0 && (visual < 0 || visual > maxVisual)) {
            const prevTransition = this.track.style.transition;
            this.track.style.transition = 'none';
            while (visual < 0) visual += n;
            while (visual > maxVisual) visual -= n;
            this.startVisual = visual;
            const instantOffset = visual * step;
            this.track.style.transform = `translate3d(${-instantOffset}px, 0, 0)`;
            void this.track.offsetWidth;
            this.track.style.transition = prevTransition;
        }

        visual = (this.startVisual || 0);
        const offset = visual * step;
        this.track.style.transform = `translate3d(${-offset}px, 0, 0)`;
    };

    Slider.prototype.gotoSlide = function (slideIndex) {
        const n = this.items.length;
        if (n <= 0) return;
        const wrapped = ((slideIndex % n) + n) % n;
        this.currentSlide = wrapped;
        this.syncWindowToCurrentSlide();
        this.startVisual = (this._headCount || 0) + this.activeIndex;
        this.updateTransform();
        this.updateUI();
    };

    Slider.prototype.prev = function () {
        const n = this.items.length;
        if (!n) return;
        this.currentSlide = ((this.currentSlide - 1) % n + n) % n;
        this.startVisual = Math.max(0, (this.startVisual || 0) - 1);
        this.updateTransform();
        this.updateUI();
    };

    Slider.prototype.next = function () {
        const n = this.items.length;
        if (!n) return;
        this.currentSlide = ((this.currentSlide + 1) % n + n) % n;
        this.startVisual = (this.startVisual || 0) + 1;
        this.updateTransform();
        this.updateUI();
    };

    Slider.prototype.attach = function () {
        if (this.btnPrev) {
            this.btnPrev.addEventListener('click', () => {
                this.prev();
            });
        }
        if (this.btnNext) {
            this.btnNext.addEventListener('click', () => {
                this.next();
            });
        }

        this.onResize = () => {
            requestAnimationFrame(() => {
                const newSPV = getSlidesPerView();
                if (newSPV !== this.slidesPerView) {
                    this.slidesPerView = newSPV;
                }
                this.layoutItems();
                this.ensureHeadClones();
                this.ensureTailClones();
                this.syncWindowToCurrentSlide();
                this.startVisual = (this._headCount || 0) + this.activeIndex;
                this.updateTotals();
                this.updateTransform();
                this.updateUI();
            });
        };
        window.addEventListener('resize', this.onResize, {passive: true});
        this.enableSwipe();
    };

    Slider.prototype.bindTransitionNormalization = function () {
        if (!this.track) return;
        this.track.addEventListener('transitionend', () => {
            const head = this._headCount || 0;
            const n = this.items.length;
            const min = head;
            const max = head + n - 1;
            if (this.startVisual == null) return;
            if (this.startVisual < min || this.startVisual > max) {
                const prev = this.track.style.transition;
                this.track.style.transition = 'none';
                if (this.startVisual < min) this.startVisual += n;
                if (this.startVisual > max) this.startVisual -= n;
                this.updateTransform();
                void this.track.offsetWidth;
                this.track.style.transition = prev;
            }
        });
    };

    Slider.prototype.getOffsetForIndex = function (index) {
        const gap = this.getGap();
        return index * (this.itemBasis + gap);
    };

    Slider.prototype.getMaxVisualStart = function () {
        const head = this._headCount || 0;
        const tail = this._tailCount || 0;
        const n = this.items.length;
        return Math.max(0, head + n + tail - this.slidesPerView);
    };

    Slider.prototype.enableSwipe = function () {
        const vp = this.viewport;
        const track = this.track;
        if (!vp || !track) return;

        vp.style.touchAction = 'pan-y';

        let dragging = false;
        let startX = 0;
        let lastX = 0;
        let startOffset = 0;
        let wasHoriz = false;

        const getClientX = (e) => {
            if (e.touches && e.touches.length) return e.touches[0].clientX;
            if (e.changedTouches && e.changedTouches.length) return e.changedTouches[0].clientX;
            return e.clientX;
        };

        const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

        const onStart = (e) => {
            if (e.button !== undefined && e.button !== 0) return;
            dragging = true;
            wasHoriz = false;
            startX = lastX = getClientX(e);
            startOffset = this.getOffsetForIndex(this.startVisual || 0);
            track.style.transition = 'none';
            if (vp.setPointerCapture && e.pointerId !== undefined) {
                try {
                    vp.setPointerCapture(e.pointerId);
                } catch (_) {
                }
            }
        };

        const onMove = (e) => {
            if (!dragging) return;
            const x = getClientX(e);
            const dx = x - startX;
            lastX = x;

            if (!wasHoriz) {
                const absDx = Math.abs(dx);
                const dy = (e.touches && e.touches[0] ? 0 : 0);
                if (absDx > 6) {
                    wasHoriz = true;
                }
            }
            if (wasHoriz && e.cancelable) e.preventDefault();

            const maxOffset = this.getOffsetForIndex(this.getMaxVisualStart());
            const desired = startOffset - dx;
            const clamped = clamp(desired, 0, maxOffset);
            track.style.transform = `translateX(${-clamped}px)`;
        };

        const onEnd = (e) => {
            if (!dragging) return;
            dragging = false;
            track.style.transition = 'transform 400ms ease';
            const dx = lastX - startX;
            const threshold = Math.max(50, this.itemBasis * 0.25);
            if (dx > threshold) {
                this.prev();
            } else if (dx < -threshold) {
                this.next();
            } else {
                this.updateTransform();
                this.updateUI();
            }
        };

        const usePointer = 'PointerEvent' in window;
        if (usePointer) {
            vp.addEventListener('pointerdown', onStart, {passive: true});
            vp.addEventListener('pointermove', onMove, {passive: false});
            vp.addEventListener('pointerup', onEnd, {passive: true});
            vp.addEventListener('pointercancel', onEnd, {passive: true});
            vp.addEventListener('pointerleave', (e) => {
                if (dragging) onEnd(e);
            }, {passive: true});
        } else {
            vp.addEventListener('touchstart', onStart, {passive: true});
            vp.addEventListener('touchmove', onMove, {passive: false});
            vp.addEventListener('touchend', onEnd, {passive: true});
            vp.addEventListener('touchcancel', onEnd, {passive: true});
            vp.addEventListener('mousedown', onStart, {passive: true});
            window.addEventListener('mousemove', onMove, {passive: false});
            window.addEventListener('mouseup', onEnd, {passive: true});
        }
    };

    Slider.prototype.startAutoplay = function () {
        this.stopAutoplay();
        const tick = () => {
            this.next();
        };
        this.interval = window.setInterval(tick, 4000);
        this._autoplayStarted = true;
    };

    Slider.prototype.stopAutoplay = function () {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    };

    Slider.prototype.restartAutoplay = function () {
        if (this._autoplayStarted) this.startAutoplay();
    };

    Slider.prototype.observeVisibilityAndStart = function () {
        const target = this.viewport || this.section;
        if (!target) return;

        if (!('IntersectionObserver' in window)) {
            this.startAutoplay();
        } else {
            const io = new IntersectionObserver((entries, observer) => {
                for (const entry of entries) {
                    if (entry.target !== target) continue;
                    if (entry.isIntersecting && entry.intersectionRatio > 0) {
                        this.startAutoplay();
                        observer.unobserve(target);
                        observer.disconnect();
                        break;
                    }
                }
            }, {root: null, threshold: 0.01});
            io.observe(target);
            this._io = io;
        }
    };

    function init() {
        const section = q('.participants');
        if (!section) return;
        const viewport = q('.participants__slider', section);
        const items = qa('.participants__slider__item', viewport);
        if (!viewport || items.length === 0) return;
        new Slider(section);
    }

    const start = () => requestAnimationFrame(init);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();