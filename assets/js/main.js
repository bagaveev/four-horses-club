(function () {
    const SEL = {
        section: '.main',
        chess1: '.bg_images__inner__chess1',
        chess2: '.bg_images__inner__chess2',
        horse: '.bg_images__inner__horse',
        pawn: '.bg_images__inner__pawn'
    };

    const SPEED = {
        chess1: -0.08,
        chess2: 0.15,
        horse: 0.09,
        pawn: -0.12
    };

    function q(sel, root = document) {
        return root.querySelector(sel);
    }

    function init() {
        const prefersReduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduce) return;

        const section = q(SEL.section);
        if (!section) return;

        const nodes = {
            chess1: q(SEL.chess1, section),
            chess2: q(SEL.chess2, section),
            horse: q(SEL.horse, section),
            pawn: q(SEL.pawn, section)
        };

        const entries = Object.entries(nodes).filter(([, el]) => !!el);
        if (entries.length === 0) return;

        for (const [, el] of entries) {
            el.style.willChange = 'transform';
        }

        let sectionTop = section.getBoundingClientRect().top + window.scrollY;
        let running = false;
        let rafId = 0;

        function updatePositions() {
            const scroll = window.scrollY - sectionTop;
            for (const [key, el] of entries) {
                const k = SPEED[key] || 0;
                const offset = Math.max(-300, Math.min(300, scroll * k));
                el.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
            }
        }

        function onScroll() {
            if (!running) return;
            if (rafId) cancelAnimationFrame(rafId);
            rafId = requestAnimationFrame(updatePositions);
        }

        function onResize() {
            sectionTop = section.getBoundingClientRect().top + window.scrollY;
            onScroll();
        }

        function start() {
            if (running) return;
            running = true;
            window.addEventListener('scroll', onScroll, {passive: true});
            window.addEventListener('resize', onResize, {passive: true});
            onResize();
        }

        function stop() {
            if (!running) return;
            running = false;
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onResize);
            if (rafId) cancelAnimationFrame(rafId);
        }

        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver((entriesList) => {
                for (const e of entriesList) {
                    if (e.target === section) {
                        if (e.isIntersecting && e.intersectionRatio > 0) {
                            start();
                        } else {
                            stop();
                        }
                    }
                }
            }, {root: null, threshold: 0.05});
            io.observe(section);
        } else {
            start();
        }
    }

    const start = () => requestAnimationFrame(init);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();