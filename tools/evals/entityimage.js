// The form-header entity image: when the record has no picture, the placeholder (initials) should paint
// with the Modern UI accent. Returns the placeholder's tag, computed colours and text; null when the
// record already has a picture (an <img> is shown instead).
module.exports = (page) => page.evaluate(() => {
    const c = document.querySelector('[data-id="entityImageContainer"]');
    if (!c) return { found: false };
    const img = c.querySelector('img');
    const ph = c.querySelector('span[role="img"]');
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--m-accent').trim();
    const grad = getComputedStyle(document.documentElement).getPropertyValue('--m-accent-grad').trim();
    if (!ph) return { found: true, picture: !!img, accent: acc };
    const cs = getComputedStyle(ph);
    return {
        found: true, picture: false, text: (ph.textContent || '').trim().slice(0, 20),
        bg: cs.backgroundColor, bgImage: cs.backgroundImage.slice(0, 90), color: cs.color,
        accent: acc, accentGrad: grad.slice(0, 80),
        size: Math.round(ph.getBoundingClientRect().width) + 'x' + Math.round(ph.getBoundingClientRect().height)
    };
});
