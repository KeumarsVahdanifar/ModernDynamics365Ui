// Computed styles of a locked (read-only) and an editable text input on a form.
module.exports = async (page) => page.evaluate(() => {
    const pick = (el) => {
        if (!el) return null;
        const cs = getComputedStyle(el);
        return { tag: el.tagName, ro: el.readOnly, dis: el.disabled, color: cs.color, fill: cs.webkitTextFillColor, opacity: cs.opacity, bg: cs.backgroundColor, scheme: cs.colorScheme, parentOpacity: getComputedStyle(el.parentElement).opacity, cls: el.className };
    };
    const safeMatch = (el, sel) => { try { return el.matches(sel.replace(/::?[a-z-]+(\([^)]*\))?/g, '') || '*'); } catch (e) { return false; } };
    const inputs = Array.from(document.querySelectorAll('[data-id$="-FieldSectionItemContainer"] input[type="text"], [data-id$="-FieldSectionItemContainer"] input:not([type])'));
    const locked = inputs.find((i) => i.readOnly || i.disabled);
    const editable = inputs.find((i) => !i.readOnly && !i.disabled);
    const rules = (el) => !el ? [] : Array.from(document.styleSheets).flatMap((ss) => { try { return Array.from(ss.cssRules); } catch (e) { return []; } })
        .filter((r) => r.selectorText && /color|opacity|fill|background/.test(r.style.cssText) && safeMatch(el, r.selectorText))
        .slice(0, 20).map((r) => r.selectorText.slice(0, 90) + ' { ' + r.style.cssText.slice(0, 170) + ' }');
    return { locked: pick(locked), editable: pick(editable), lockedRules: rules(locked), editableRules: rules(editable) };
});
