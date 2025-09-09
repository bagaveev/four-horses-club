(function () {
    function q(sel, root = document) {
        return root.querySelector(sel);
    }

    function qa(sel, root = document) {
        return Array.from(root.querySelectorAll(sel));
    }

    const BP = 1024;

    function StagesSlider(section) {
        this.section = section;
        this.blocks = q('.stages__blocks', section);
        this.items = qa('.stages__blocks__item', this.blocks);
        this.track = null;
        this.controls = null;
        this.index = 0;
        this.total = 5;

        this.originalParent = this.blocks;
        this.originalSiblings = this.items.slice();

        this.ensureActivatedIfNeeded();
        this.onResize = this.onResize.bind(this);
        window.addEventListener('resize', this.onResize, {passive: true});
    }

    StagesSlider.prototype.onResize = function () {
        this.ensureActivatedIfNeeded();
    };

    StagesSlider.prototype.shouldBeActive = function () {
        return window.innerWidth <= BP;
    };

    StagesSlider.prototype.ensureActivatedIfNeeded = function () {
        if (this.shouldBeActive()) {
            this.activate();
        } else {
            this.deactivate();
        }
    };

    StagesSlider.prototype.activate = function () {
        if (this.blocks.classList.contains('js-stages-slider')) return;
        const track = document.createElement('div');
        track.className = 'stages__track';

        const groups = [[0, 1], [2], [3, 4], [5], [6]];
        const createdSlides = [];
        groups.forEach((idxs) => {
            const slide = document.createElement('div');
            slide.className = 'stages__slide';
            idxs.forEach(i => {
                const el = this.originalSiblings[i];
                if (el) slide.appendChild(el);
            });
            createdSlides.push(slide);
            track.appendChild(slide);
        });

        while (this.blocks.firstChild) {
            this.blocks.removeChild(this.blocks.firstChild);
        }
        this.blocks.appendChild(track);
        this.track = track;
        this.blocks.classList.add('js-stages-slider');

        this.buildControls();
        this.updateUI();
        this.updateTransform();
    };

    StagesSlider.prototype.deactivate = function () {
        if (!this.blocks.classList.contains('js-stages-slider')) return;
        while (this.blocks.firstChild) {
            this.blocks.removeChild(this.blocks.firstChild);
        }
        this.originalSiblings.forEach(el => this.blocks.appendChild(el));

        this.track = null;
        this.blocks.classList.remove('js-stages-slider');
        this.index = 0;
    };

    StagesSlider.prototype.buildControls = function () {
        if (this.controls) return;
        const ctrl = q('.stages__switcher', this.section);
        if (!ctrl) return;
        const left = q('.switcher__button_left', ctrl);
        const right = q('.switcher__button_right', ctrl);
        const dots = qa('.stages__dot', ctrl);

        this.controls = ctrl;
        this.btnPrev = left;
        this.btnNext = right;
        this.dots = dots;

        if (this.btnPrev) this.btnPrev.addEventListener('click', () => {
            if (!this.btnPrev.classList.contains('disabled')) this.prev();
        });
        if (this.btnNext) this.btnNext.addEventListener('click', () => {
            if (!this.btnNext.classList.contains('disabled')) this.next();
        });
        if (this.dots && this.dots.length) {
            this.dots.forEach((dot, i) => {
                dot.addEventListener('click', () => this.goto(i));
            });
        }
    };

    StagesSlider.prototype.updateTransform = function () {
        if (!this.track) return;
        const offset = this.index * this.blocks.getBoundingClientRect().width;
        this.track.style.transform = 'translateX(' + (-offset) + 'px)';
    };

    StagesSlider.prototype.updateUI = function () {
        if (this.btnPrev) this.btnPrev.classList.toggle('disabled', this.index === 0);
        if (this.btnNext) this.btnNext.classList.toggle('disabled', this.index === this.total - 1);
        if (this.dots) {
            this.dots.forEach((d, i) => d.classList.toggle('active', i === this.index));
        }
    };

    StagesSlider.prototype.goto = function (i) {
        const clamped = Math.max(0, Math.min(this.total - 1, i));
        if (clamped === this.index) return;
        this.index = clamped;
        this.updateTransform();
        this.updateUI();
    };

    StagesSlider.prototype.prev = function () {
        this.goto(this.index - 1);
    };
    StagesSlider.prototype.next = function () {
        this.goto(this.index + 1);
    };

    function init() {
        const section = q('.stages');
        if (!section) return;
        const slider = new StagesSlider(section);
        let prevW = window.innerWidth;
        window.addEventListener('resize', () => {
            if (slider.track && window.innerWidth !== prevW) {
                prevW = window.innerWidth;
                slider.updateTransform();
            }
        }, {passive: true});
    }

    const start = () => requestAnimationFrame(init);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();