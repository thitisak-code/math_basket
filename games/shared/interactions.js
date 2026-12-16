const basket = document.querySelector('#basket');
const hint = document.querySelector('.answer-hint');
const instruction = location.search.includes('camera') ? 'จีบนิ้วหยิบคำตอบ แล้วคลายนิ้วที่ตะกร้า' : 'ลากคำตอบด้านบนมาปล่อยลงตะกร้า';
let grab = null;

function inside(el, x, y, pad = 0) {
    const r = el.getBoundingClientRect();
    return x >= r.left-pad && x <= r.right+pad && y >= r.top-pad && y <= r.bottom+pad;
}

function resetInteraction() {
    grab?.button.classList.remove('picked');
    grab?.copy?.remove();
    grab = null;
    basket.classList.remove('ready');
    basket.tabIndex = -1;
    hint.textContent = instruction;
    document.querySelector('.hovered')?.classList.remove('hovered');
}

function pickup(button, source, x, y) {
    if (isLocked || grab) return;
    const copy = button.cloneNode(true);
    copy.classList.add('dragging');
    copy.setAttribute('aria-hidden','true');
    copy.tabIndex = -1;
    copy.style.width = button.offsetWidth + 'px';
    document.body.append(copy);
    grab = { button, source, copy };
    button.classList.add('picked');
    moveGrab(x,y);
}

function moveGrab(x,y) {
    grab.copy.style.left = x + 'px';
    grab.copy.style.top = y + 'px';
    basket.classList.toggle('ready', inside(basket,x,y,12));
}

function release(x,y) {
    const button = grab.button;
    resetInteraction();
    if (inside(basket,x,y,12)) handleAnswer(button,button.dataset.choice);
}

function bindPointerChoice(button) {
    button.onpointerdown = e => {
        if (grab || isLocked || e.button !== 0) return;
        button.setPointerCapture(e.pointerId);
        pickup(button,e.pointerId,e.clientX,e.clientY);
    };
    button.onpointermove = e => {
        if (grab?.source === e.pointerId) moveGrab(e.clientX,e.clientY);
    };
    button.onpointerup = e => {
        if (grab?.source === e.pointerId) release(e.clientX,e.clientY);
    };
    button.onlostpointercapture = e => {
        if (grab?.source === e.pointerId) resetInteraction();
    };
    button.onclick = e => {
        if (e.detail || isLocked || grab) return;
        grab = {button,source:'keyboard'};
        button.classList.add('picked');
        basket.tabIndex = 0;
        basket.focus();
        hint.textContent = 'กด Enter เพื่อวาง หรือ Esc เพื่อยกเลิก';
    };
}
basket.onclick = () => {
    if (grab?.source !== 'keyboard') return;
    const button = grab.button;
    resetInteraction();
    handleAnswer(button,button.dataset.choice);
};
basket.onblur = () => {
    if (grab?.source === 'keyboard') resetInteraction();
};
window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && grab) {
        const button = grab.button;
        resetInteraction();
        button.focus();
    }
});
window.addEventListener('blur', resetInteraction);

function processHand(x,y,pinch,previous) {
    if (grab) {
        if (grab.source === 'hand') {
            if (pinch) moveGrab(x,y);
            else release(x,y);
        }
        return;
    }
    const target = [...document.querySelectorAll('.view.active .ar-target:enabled')].find(el => inside(el,x,y,8));
    document.querySelector('.hovered')?.classList.remove('hovered');
    target?.classList.add('hovered');
    if (!target || !pinch || previous) return;
    if (target.id === 'btn-restart') target.click();
    else pickup(target,'hand',x,y);
}
