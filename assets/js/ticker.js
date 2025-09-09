(function () {
    const PHRASES = [
        'Дело помощи утопающим — дело рук самих утопающих!',
        'Шахматы двигают вперед не только культуру, но и экономику!',
        'Лед тронулся, господа присяжные заседатели!'
    ];

    function createSeparator() {
        const dot = document.createElement('span');
        dot.className = 'ticker__sep';
        return dot;
    }

    function createItem(text) {
        const item = document.createElement('span');
        item.className = 'ticker__item';
        item.textContent = text;
        return item;
    }

    function buildSequence() {
        const frag = document.createDocumentFragment();
        PHRASES.forEach((t, i) => {
            frag.appendChild(createItem(t));
            if (i !== PHRASES.length) frag.appendChild(createSeparator());
        });
        return frag;
    }

    function createTicker() {
        const root = document.createElement('section');
        root.className = 'ticker';
        const inner = document.createElement('div');
        inner.className = 'ticker__inner';

        const rail = document.createElement('div');
        rail.className = 'ticker__rail';

        const track1 = document.createElement('div');
        track1.className = 'ticker__track';
        track1.appendChild(buildSequence());

        const track2 = document.createElement('div');
        track2.className = 'ticker__track';
        track2.appendChild(buildSequence());

        rail.appendChild(track1);
        rail.appendChild(track2);
        inner.appendChild(rail);
        root.appendChild(inner);
        return root;
    }

    function mountTickerBefore(refNode) {
        if (!refNode || !refNode.parentNode) return null;
        const ticker = createTicker();
        refNode.parentNode.insertBefore(ticker, refNode);
        return ticker;
    }

    function mountTickerAfter(refNode) {
        if (!refNode || !refNode.parentNode) return null;
        const ticker = createTicker();
        refNode.parentNode.insertBefore(ticker, refNode.nextSibling);
        return ticker;
    }

    function initTickers() {
        const mainSection = document.querySelector('.main');
        if (mainSection) {
            mountTickerAfter(mainSection);
        }
        const footer = document.querySelector('footer');
        if (footer) {
            mountTickerBefore(footer);
        }
    }

    function startWhenReady() {
        const start = () => requestAnimationFrame(initTickers);
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', start);
        } else {
            start();
        }
    }

    startWhenReady();
})();
