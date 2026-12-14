const byId = id => document.getElementById(id);
const projectOf = el => PROJECTS_DATA[el.closest('article').dataset.index];
const projects = new Map(PROJECTS_DATA.map(p => [p.id, p]));
const saved = {};
let library = false, collection = 'all';

function readList(name) {
    try {
        return JSON.parse(localStorage.getItem('portal-' + name) || '[]').filter(id => projects.has(id));
    } catch { return []; }
}
function saveList(name, ids) {
    saved[name] = ids;
    localStorage.setItem('portal-' + name, JSON.stringify(ids));
}
function setLibrary(on) {
    library = on;
    if (!on) requestAnimationFrame(resumeLab);
    document.body.classList.toggle('library', on);
    byId('mode').textContent = on ? '3D 實驗室' : '資源館';
    localStorage.setItem('portal-view', on ? 'grid' : 'lab');
}
function openLibrary(focus = true) {
    setLibrary(true);
    focusDeskItem('all');
    if (focus) byId('search-input').focus();
}
function toggleLibrary() {
    if (library) resetCameraAndCloseDrawer();
    else setLibrary(true);
}
function collectionItems() {
    if (collection === 'offline') return PROJECTS_DATA.filter(p => p.offline);
    return collection === 'all' ? PROJECTS_DATA : saved[collection].map(id => projects.get(id));
}
function selectList(name, render = true) {
    collection = name;
    document.querySelectorAll('[data-list]').forEach(btn => {
        btn.setAttribute('aria-pressed', btn.dataset.list === name);
    });
    if (render) {
        byId('search-input').value = '';
        switchCategoryFilter('all');
        byId('projects-list').scrollTop = 0;
    }
}
function remember(p) {
    saveList('recent', [p.id, ...readList('recent').filter(id => id !== p.id)].slice(0, 20));
}
function starItem(btn) {
    const {id} = projectOf(btn);
    const stars = readList('stars');
    const add = !stars.includes(id);
    saveList('stars', add ? [id, ...stars] : stars.filter(key => key !== id));
    btn.setAttribute('aria-pressed', add);
    if (collection === 'stars') renderProjectsList();
}
for (const key of ['stars','recent']) saved[key] = readList(key);
byId('collections').onclick = e => {
    if (e.target.dataset.list) selectList(e.target.dataset.list);
};
document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.target.matches('input, textarea') &&
        !document.querySelector('#teacher-modal.flex, #share-modal.flex, dialog[open]')) {
        e.preventDefault();
        openLibrary();
    }
});

const lab = {};
function setDaylight(day) {
    lab.day = day;
    byId('light').textContent = day ? '夜色' : '日光';
    localStorage.setItem('lab-day', day);
    scene.background.setHex(day ? 0x98b8ce : 0x070a12);
    scene.fog.color.copy(scene.background);
    lab.sky.intensity = day ? .95 : .12;
    lab.ambient.intensity = day ? .8 : 1.35;
    mainSpotLight.color.setHex(day ? 0xffedd0 : 0xe4f3ff);
    mainSpotLight.position.x = day ? -6 : 1;
    lab.tableMat.color.setHex(day ? 0xb98559 : 0x243450);
    lab.tableMat.roughness = day ? .58 : .29;
    lab.matMaterial.color.setHex(day ? 0x486973 : 0x0f172a);
}

saved.lesson = readList('lesson');
let sequence, slide, sharedLesson;
function planCount() {
    byId('plan').textContent = '備課 (' + saved.lesson.length + ')';
}
planCount();
function toggleLesson(btn) {
    const {id} = projectOf(btn);
    const add = !saved.lesson.includes(id);
    saveList('lesson', add ? [...saved.lesson, id] : saved.lesson.filter(key => key !== id));
    btn.setAttribute('aria-pressed', add);
    btn.textContent = add ? '已加入課程' : '＋ 課程';
    planCount();
}
function showLesson(ids, expected) {
    sharedLesson = !!ids;
    sequence = ids || saved.lesson;
    byId('lesson-heading').textContent = ids ? '分享的課程' : '今天的課程';
    byId('lesson-help').textContent = ids ?
        (expected === ids.length ? '依序選擇教材即可開始。' : '部分教材已下架或連結無效。') :
        '在教材卡片按「＋ 課程」，拖曳或用箭頭排序。清單會保存在此瀏覽器。';
    drawSequence();
    byId('lesson').showModal();
}
function drawSequence() {
    byId('lesson-actions').hidden = !sequence.length;
    const list = byId('sequence');
    list.replaceChildren();
    sequence.forEach((id,i) => {
        const row = document.createElement('li');
        const title = document.createElement('button');
        title.textContent = (i+1) + '. ' + projects.get(id).title;
        title.onclick = () => teach(i);
        row.append(title);
        if (!sharedLesson) {
            row.draggable = true;
            row.ondragstart = e => e.dataTransfer.setData('text/plain', id);
            row.ondragover = e => e.preventDefault();
            row.ondrop = e => {
                e.preventDefault();
                const from = sequence.indexOf(e.dataTransfer.getData('text/plain'));
                if (from >= 0) moveLesson(from,i);
            };
            for (const [label, dest, hint] of [['↑',i-1,'上移'],['↓',i+1,'下移'],['×',null,'移除']]) {
                const btn = document.createElement('button');
                btn.className = 'action';
                btn.title = hint;
                btn.textContent = label;
                btn.disabled = dest < 0 || dest >= sequence.length;
                btn.onclick = () => moveLesson(i,dest);
                row.append(btn);
            }
        }
        list.append(row);
    });
}
function moveLesson(from,to) {
    const [id] = sequence.splice(from,1);
    if (to !== null) sequence.splice(to,0,id);
    saveList('lesson',sequence);
    planCount();
    drawSequence();
    renderProjectsList();
}
function shareLesson() {
    const url = new URL(location.pathname, location.origin === 'null' ? location.href : location.origin);
    url.hash = 'lesson=' + sequence.map(id => projects.get(id).code).join('.');
    byId('lesson').close();
    showQR('課程分享 · ' + sequence.length + ' 項教材', url.href);
}
function teach(i) {
    const p = projects.get(sequence[i]);
    if (!p) return;
    remember(p);
    slide = i;
    byId('slide-title').textContent = (i+1) + ' / ' + sequence.length + '　' + p.title;
    byId('prev').disabled = !i;
    byId('next').disabled = i === sequence.length-1;
    byId('popout').href = byId('demo').src = p.demoUrl;
    const stage = byId('stage');
    if (!stage.open) {
        stage.showModal();
        document.documentElement.requestFullscreen?.().catch(() => {});
    }
}
byId('stage').onclose = () => {
    byId('demo').src = 'about:blank';
    if (document.fullscreenElement) document.exitFullscreen();
};

function resumeLab() {
    if (library || byId('stage').open) return;
    if (!hasWebGL) launchLab();
    else if (rafId === null) animate();
}
byId('stage').addEventListener('close', resumeLab);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => { byId('offline').textContent = '✓ 離線教材'; })
        .catch(() => { byId('offline').textContent = '離線未就緒'; });
}
window.addEventListener('offline', () => {
    if (isDrawerOpen) selectList('offline');
});
